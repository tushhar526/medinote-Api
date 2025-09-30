import Session from "../models/Session.js";
import { Client as MinioClient } from "minio";
import fs from "fs";
import path from "path";
import ffmpeg from "fluent-ffmpeg";
import OpenAI from "openai";

const TEMP_DIR = path.join(process.cwd(), "temp");
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// MinIO client (correct instantiation)
const minioClient = new MinioClient({
  endPoint: process.env.MINIO_ENDPOINT || "127.0.0.1",
  port: Number(process.env.MINIO_PORT || 9000),
  useSSL: process.env.MINIO_USE_SSL === "true" || false,
  accessKey: process.env.MINIO_ACCESS_KEY,
  secretKey: process.env.MINIO_SECRET_KEY,
});

const BUCKET_NAME = process.env.MINIO_BUCKET || "medinote";

const uploadChunkToMinio = (filePath, chunkName) => {
  return new Promise((resolve, reject) => {
    minioClient.fPutObject(
      BUCKET_NAME,
      chunkName,
      filePath,
      {},
      (err /*, etag*/) => {
        if (err) return reject(err);
        // note: MinIO default public URL on local is this; adjust if behind proxy
        resolve(`http://${minioClient.host || "127.0.0.1"}:${minioClient.port}/${BUCKET_NAME}/${chunkName}`);
      }
    );
  });
};

const downloadChunk = (objectName, destPath) => {
  return new Promise((resolve, reject) => {
    minioClient.fGetObject(BUCKET_NAME, objectName, destPath, (err) => {
      if (err) return reject(err);
      resolve(destPath);
    });
  });
};

// ----------------- Controller functions -----------------

// Create session
export const createSession = async (req, res) => {
  try {
    const { userId, patientId, patientName = "", status = "recording", startTime, templateId = null } = req.body;

    if (!userId || !patientId) {
      return res.status(400).json({ message: "userId and patientId are required" });
    }

    const session = await Session.create({
      userId,
      patientId,
      patientName,
      status,
      startTime: startTime ? new Date(startTime) : undefined,
      templateId,
    });

    return res.status(201).json({ id: session._id });
  } catch (err) {
    console.error("createSession error:", err);
    return res.status(500).json({ message: err.message });
  }
};

// Upload chunk endpoint
export const uploadChunk = async (req, res) => {
  try {
    const { sessionId, chunkNumber } = req.body;
    const file = req.file; // multer middleware should attach file

    if (!file) return res.status(400).json({ message: "No file uploaded" });

    const ext = path.extname(file.originalname) || ".wav";
    const chunkName = `session_${sessionId}_chunk_${chunkNumber}${ext}`;

    // Upload chunk to MinIO
    const publicUrl = await uploadChunkToMinio(file.path, chunkName);

    // Update session document
    const session = await Session.findById(sessionId);
    if (!session) {
      // cleanup local file
      try { fs.unlinkSync(file.path); } catch (e) {}
      return res.status(404).json({ message: "Session not found" });
    }

    session.chunks.push({
      chunkNumber: Number(chunkNumber),
      minioPath: chunkName,
      publicUrl,
      mimeType: file.mimetype,
    });

    await session.save();

    // Remove local temp file
    try { fs.unlinkSync(file.path); } catch (e) {}

    return res.json({ message: "Chunk uploaded", publicUrl });
  } catch (err) {
    console.error("uploadChunk error:", err);
    return res.status(500).json({ message: err.message });
  }
};

// Transcribe session audio (frontend transcript optional)
export const transcribeSessionAudio = async (req, res) => {
  try {
    const { sessionId, transcript } = req.body;
    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: "Session not found" });

    // If frontend provided transcript, save and return
    if (transcript && transcript.trim() !== "") {
      session.transcript = transcript;
      session.transcriptStatus = "completed";
      await session.save();
      return res.json({ transcript: session.transcript, source: "frontend" });
    }

    // else run backend transcription
    if (!session.chunks || session.chunks.length === 0) {
      return res.status(400).json({ message: "No audio chunks found." });
    }

    session.transcriptStatus = "processing";
    await session.save();

    // Download all chunks locally (ensure temp dir)
    const chunkPaths = [];
    for (const chunk of session.chunks) {
      const ext = path.extname(chunk.minioPath || chunk.gcsPath) || ".mp3";
      const localPath = path.join(TEMP_DIR, `session_${sessionId}_chunk_${chunk.chunkNumber}${ext}`);
      await downloadChunk(chunk.minioPath || chunk.gcsPath, localPath);
      chunkPaths.push(localPath);
    }

    // Merge chunks using ffmpeg (requires ffmpeg installed in PATH)
    const combinedAudioPath = path.join(TEMP_DIR, `session_${sessionId}_combined.mp3`);
    await new Promise((resolve, reject) => {
      const command = ffmpeg();
      chunkPaths.forEach((chunkPath) => command.input(chunkPath));
      command
        .on("error", (err) => reject(err))
        .on("end", () => resolve())
        .mergeToFile(combinedAudioPath);
    });

    // Transcribe with OpenAI Whisper
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const transcription = await openai.audio.transcriptions.create({
      file: fs.createReadStream(combinedAudioPath),
      model: "whisper-1",
    });

    session.transcript = transcription.text;
    session.transcriptStatus = "completed";
    await session.save();

    // Cleanup local files
    try { fs.unlinkSync(combinedAudioPath); } catch (e) {}
    chunkPaths.forEach((p) => {
      try { fs.unlinkSync(p); } catch (e) {}
    });

    return res.json({ transcript: transcription.text, source: "openai" });
  } catch (err) {
    console.error("transcribeSessionAudio error:", err);
    return res.status(500).json({ message: err.message });
  }
};

// Get one session (details + chunks)
export const getSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = await Session.findById(sessionId);
    if (!session) return res.status(404).json({ message: "Session not found" });

    return res.json({
      id: session._id,
      userId: session.userId,
      patientId: session.patientId,
      patientName: session.patientName,
      templateId: session.templateId,
      status: session.status,
      startTime: session.startTime,
      endTime: session.endTime,
      transcript: session.transcript,
      transcriptStatus: session.transcriptStatus,
      chunks: session.chunks.map((c) => ({
        chunkNumber: c.chunkNumber,
        minioPath: c.minioPath,
        publicUrl: c.publicUrl,
        mimeType: c.mimeType,
      })),
      clinicalNotes: session.clinicalNotes || [],
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    });
  } catch (err) {
    console.error("getSession error:", err);
    return res.status(500).json({ message: err.message });
  }
};

// Get all sessions for a user
export const getSessionsByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const sessions = await Session.find({ userId }).sort({ createdAt: -1 });
    return res.json({ sessions });
  } catch (err) {
    console.error("getSessionsByUser error:", err);
    return res.status(500).json({ message: err.message });
  }
};
