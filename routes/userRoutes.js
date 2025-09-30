import express from 'express';
import { getUsers, createUser, getCurrentUser } from '../controllers/userController.js';
import { protect } from "../middleware/authmiddleware.js";

const router = express.Router();

router.get('/', getUsers);
router.get('/me', protect, getCurrentUser);
router.post('/', createUser);

export default router;
