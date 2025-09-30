import Template from '../models/Template.js';

// Fetch all templates for a user
export const fetchUserTemplates = async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).json({ error: 'userId is required' });

    const templates = await Template.find({ userId });
    res.json({ success: true, data: templates });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
};

// Fetch single template by ID
export const fetchTemplateById = async (req, res) => {
  try {
    const { id } = req.params;
    const template = await Template.findById(id);
    if (!template) return res.status(404).json({ error: 'Template not found' });

    res.json({ success: true, data: template });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
};

// Create a new template
export const createTemplate = async (req, res) => {
  try {
    const { title, type, userId } = req.body;
    if (!title || !userId) return res.status(400).json({ error: 'title and userId are required' });

    const template = await Template.create({ title, type, userId });
    res.status(201).json({ success: true, data: template });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
};

// Update a template
export const updateTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, type } = req.body;

    const template = await Template.findByIdAndUpdate(id, { title, type }, { new: true });
    if (!template) return res.status(404).json({ error: 'Template not found' });

    res.json({ success: true, data: template });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
};

// Delete a template
export const deleteTemplate = async (req, res) => {
  try {
    const { id } = req.params;
    const template = await Template.findByIdAndDelete(id);
    if (!template) return res.status(404).json({ error: 'Template not found' });

    res.json({ success: true, message: 'Template deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  }
};
