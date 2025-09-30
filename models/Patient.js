import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  pronouns: { type: String, default: null },
  email: { type: String, default: null },
  background: { type: String, default: null },
  medical_history: { type: String, default: null },
  family_history: { type: String, default: null },
  social_history: { type: String, default: null },
  previous_treatment: { type: String, default: null },
}, { timestamps: true });

export default mongoose.model('Patient', patientSchema);
