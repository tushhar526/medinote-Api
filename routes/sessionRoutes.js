import express from "express";
import multer from "multer";
import {
  createSession,
  uploadChunk,
  transcribeSessionAudio,
  getSession,
  getSessionsByUser,
} from "../controllers/sessionController.js";
import { protect } from "../middleware/authmiddleware.js";

const router = express.Router();

const upload = multer({ dest: "temp/" });

// -------------------- Routes --------------------

// Create a new session
router.post("/upload-session", protect, createSession);

// Upload a single audio chunk
router.post("/upload-chunk", protect, upload.single("file"), uploadChunk);

// Transcribe session audio (backend or frontend transcript)
router.post("/transcribe", protect, transcribeSessionAudio);

// Get session details by ID
router.get("/:sessionId", protect, getSession);

// Get all sessions for a specific user
router.get("/user/:userId", protect, getSessionsByUser);

export default router;
