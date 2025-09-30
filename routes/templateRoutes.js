import express from 'express';
import {
  fetchUserTemplates,
  fetchTemplateById,
  createTemplate,
  updateTemplate,
  deleteTemplate
} from '../controllers/templateController.js';

const router = express.Router();

// Fetch all templates for a user
router.get('/fetch-default-template-ext', fetchUserTemplates);

// Fetch single template
router.get('/:id', fetchTemplateById);

// Create a template
router.post('/add-template', createTemplate);

// Update a template
router.put('/update-template/:id', updateTemplate);

// Delete a template
router.delete('/delete-template/:id', deleteTemplate);

export default router;
