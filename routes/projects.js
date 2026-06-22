const express = require('express');
const router = express.Router();
const Project = require('../models/Project');

// GET all projects
router.get('/', async (req, res) => {
  try {
    const projects = await Project.find()
      .populate('clientId', 'name email')
      .populate('contractorId', 'name email')
      .sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET single project by ID
router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('clientId', 'name email')
      .populate('contractorId', 'name email');
      
    if (!project) return res.status(404).json({ message: 'Project not found' });
    res.json(project);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST create new project (Usually done by the Client)
router.post('/', async (req, res) => {
  const project = new Project({
    clientId: req.body.clientId,
    contractorId: req.body.contractorId, // Can be null initially if they haven't assigned one
    title: req.body.title,
    description: req.body.description,
    totalContractValue: req.body.totalContractValue,
    // Calculate 5% advisory fee automatically
    advisoryFee: req.body.totalContractValue * 0.05,
    contractPdfUrl: req.body.contractPdfUrl
  });

  try {
    const newProject = await project.save();
    res.status(201).json(newProject);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PATCH update project (e.g., pay fee, assign contractor, update status)
router.patch('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    if (req.body.title != null) project.title = req.body.title;
    if (req.body.description != null) project.description = req.body.description;
    if (req.body.contractorId != null) project.contractorId = req.body.contractorId;
    if (req.body.status != null) project.status = req.body.status;
    if (req.body.advisoryFeePaid != null) project.advisoryFeePaid = req.body.advisoryFeePaid;

    const updatedProject = await project.save();
    res.json(updatedProject);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE project
router.delete('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    await project.deleteOne();
    res.json({ message: 'Project deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
