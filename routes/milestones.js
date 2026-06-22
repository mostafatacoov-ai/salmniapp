const express = require('express');
const router = express.Router();
const Milestone = require('../models/Milestone');
const Project = require('../models/Project');
// GET all milestones (Global for Admin Scheduler)
router.get('/', async (req, res) => {
  try {
    const milestones = await Milestone.find()
      .populate('projectId')
      .sort({ createdAt: -1 });
    res.json(milestones);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET all milestones for a specific project
router.get('/project/:projectId', async (req, res) => {
  try {
    const milestones = await Milestone.find({ projectId: req.params.projectId })
      .sort({ orderIndex: 1 }); // Sort chronologically by orderIndex
    res.json(milestones);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET single milestone by ID
router.get('/:id', async (req, res) => {
  try {
    const milestone = await Milestone.findById(req.params.id).populate('projectId');
    if (!milestone) return res.status(404).json({ message: 'Milestone not found' });
    res.json(milestone);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST create new milestone
router.post('/', async (req, res) => {
  try {
    // Validate project exists
    const project = await Project.findById(req.body.projectId);
    if (!project) return res.status(404).json({ message: 'Linked project not found' });

    const milestone = new Milestone({
      projectId: req.body.projectId,
      title: req.body.title,
      description: req.body.description,
      orderIndex: req.body.orderIndex,
      status: req.body.status || 'PENDING'
    });

    const newMilestone = await milestone.save();
    res.status(201).json(newMilestone);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// PATCH update milestone (e.g. Contractor clicks "Ready for Inspection" or Advisor Approves)
router.patch('/:id', async (req, res) => {
  try {
    const milestone = await Milestone.findById(req.params.id);
    if (!milestone) return res.status(404).json({ message: 'Milestone not found' });

    if (req.body.title != null) milestone.title = req.body.title;
    if (req.body.description != null) milestone.description = req.body.description;
    if (req.body.status != null) milestone.status = req.body.status;
    if (req.body.orderIndex != null) milestone.orderIndex = req.body.orderIndex;

    const updatedMilestone = await milestone.save();
    res.json(updatedMilestone);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE milestone
router.delete('/:id', async (req, res) => {
  try {
    const milestone = await Milestone.findById(req.params.id);
    if (!milestone) return res.status(404).json({ message: 'Milestone not found' });

    await milestone.deleteOne();
    res.json({ message: 'Milestone deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
