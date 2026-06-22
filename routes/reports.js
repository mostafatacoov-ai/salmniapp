const express = require('express');
const router = express.Router();
const { upload, uploadFileToGCS } = require('../utils/gcs');
const Report = require('../models/Report');
const Milestone = require('../models/Milestone');
// GET all reports globally (for easy listing in Client Portal)
router.get('/', async (req, res) => {
  try {
    const reports = await Report.find()
      .populate('milestoneId')
      .populate('advisorId', 'name')
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET all reports for a specific milestone
router.get('/milestone/:milestoneId', async (req, res) => {
  try {
    const reports = await Report.find({ milestoneId: req.params.milestoneId })
      .populate('advisorId', 'name')
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// POST create a new inspection report with photos
// Expected form-data: photos (array of files up to 5), milestoneId, advisorId, notes, status (APPROVED/REJECTED)
router.post('/', upload.array('photos', 5), async (req, res) => {
  try {
    const { milestoneId, advisorId, notes, status } = req.body;

    if (!milestoneId || !advisorId || !notes || !status) {
      return res.status(400).json({ message: 'Missing required fields.' });
    }

    // Upload all photos to GCS in parallel
    const imageUrls = [];
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map(file => uploadFileToGCS(file, 'inspections'));
      const urls = await Promise.all(uploadPromises);
      imageUrls.push(...urls);
    }

    // Create Report
    const report = new Report({
      milestoneId,
      advisorId,
      notes,
      imageUrls,
      status
    });

    const newReport = await report.save();

    // Auto-update the Milestone status based on the report
    const milestone = await Milestone.findById(milestoneId);
    if (milestone) {
      milestone.status = status === 'APPROVED' ? 'APPROVED' : 'FIX_REQUIRED';
      await milestone.save();
    }

    res.status(201).json(newReport);
  } catch (error) {
    console.error('Report Creation Error:', error);
    res.status(500).json({ message: 'Failed to create report.' });
  }
});

module.exports = router;
