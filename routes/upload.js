const express = require('express');
const router = express.Router();
const { upload, uploadFileToGCS } = require('../utils/gcs');
const Project = require('../models/Project');

// POST upload contract PDF
// Expected form-data: file (the PDF), projectId
router.post('/contract', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }

    const projectId = req.body.projectId;
    if (!projectId) {
      return res.status(400).json({ message: 'projectId is required.' });
    }

    // Upload to GCS
    const publicUrl = await uploadFileToGCS(req.file, 'contracts');

    // Update the Project document
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    project.contractPdfUrl = publicUrl;
    await project.save();

    res.status(200).json({ 
      message: 'Contract uploaded successfully', 
      url: publicUrl 
    });
  } catch (error) {
    console.error('Upload Error:', error);
    res.status(500).json({ message: 'Failed to upload contract.' });
  }
});

// POST upload generic media (e.g. inspection photos)
router.post('/media', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded.' });
    }
    // Upload to GCS
    const publicUrl = await uploadFileToGCS(req.file, 'inspections');
    res.status(200).json({ 
      message: 'Media uploaded successfully', 
      url: publicUrl 
    });
  } catch (error) {
    console.error('Media Upload Error:', error);
    res.status(500).json({ message: 'Failed to upload media.' });
  }
});

module.exports = router;
