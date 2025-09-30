import express from 'express';
import {
  getPatients,
  addPatient,
  getPatientDetails
} from '../controllers/patientController.js';
import { protect } from "../middleware/authmiddleware.js";

const router = express.Router();

router.get('/v1/patients', protect, getPatients);

router.post('/v1/add-patient-ext', addPatient);

router.get('/v1/patient-details/:patientId', getPatientDetails);

export default router;
