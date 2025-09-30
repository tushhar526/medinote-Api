import mongoose from 'mongoose';

const templateSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }, // optional, for user-specific templates
  title: { type: String, required: true }, // human-readable template name
  type: { type: String, enum: ['default', 'predefined', 'custom'], default: 'default' }, // template category
}, { timestamps: true });

export default mongoose.model('Template', templateSchema);
