import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, 
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  patientName: { type: String }, // for display
  templateId: { type: String, default: null }, // session template
  status: { type: String, enum: ['recording', 'completed', 'failed'], default: 'recording' },
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date, default: null },
  transcript: { type: String, default: null },
  transcriptStatus: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing' },
  chunks: [{
    chunkNumber: Number,
    minioPath: String,
    publicUrl: String,
    mimeType: String
  }],
  clinicalNotes: [{ type: String }],
}, { timestamps: true });

export default mongoose.model('Session', sessionSchema);
