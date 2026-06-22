const { Storage } = require('@google-cloud/storage');
const multer = require('multer');
const path = require('path');

// Initialize GCS client
// Note: This relies on the GOOGLE_APPLICATION_CREDENTIALS environment variable
// pointing to your service account JSON file.
const storage = new Storage();

const bucketName = process.env.GCS_BUCKET_NAME || 'salimni-media-bucket';
const bucket = storage.bucket(bucketName);

// Setup Multer to keep files in memory before uploading to GCS
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB file size limit
  },
});

/**
 * Uploads a file buffer to Google Cloud Storage
 * @param {Object} file - The multer file object
 * @param {String} folder - The folder prefix (e.g., 'contracts' or 'inspections')
 * @returns {Promise<String>} - The public URL of the uploaded file
 */
const uploadFileToGCS = async (file, folder = 'misc') => {
  if (!file) return null;

  const originalName = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
  const blobName = `${folder}/${Date.now()}_${originalName}`;
  const blob = bucket.file(blobName);

  const stream = blob.createWriteStream({
    resumable: false,
    contentType: file.mimetype,
  });

  return new Promise((resolve, reject) => {
    stream.on('error', (err) => {
      reject(err);
    });

    stream.on('finish', async () => {
      // Make the file publicly accessible (ensure your bucket allows public reads)
      // await blob.makePublic(); 
      
      // Return the public URL
      const publicUrl = `https://storage.googleapis.com/${bucketName}/${blob.name}`;
      resolve(publicUrl);
    });

    stream.end(file.buffer);
  });
};

module.exports = {
  upload,
  uploadFileToGCS,
};
