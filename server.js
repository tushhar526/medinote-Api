import 'dotenv/config';   // instead of require('dotenv').config()
import express from 'express';
import cors from 'cors';
import connectDB from './src/config/db.js'; // use .js
import patientRoutes from './routes/patientRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import templateRoutes from './routes/templateRoutes.js';
import userRoutes from './routes/userRoutes.js';
import authRoutes from "./routes/authRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Connect Database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/users', userRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/sessions', sessionRoutes);
app.use("/api/auth", authRoutes);
app.use('/api/templates', templateRoutes);

// Start Server
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
