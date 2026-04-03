const express = require('express');
const { protect, authorise } = require('../middleware/auth');
const upload = require('../middleware/upload');
const {
  uploadVideo,
  getVideos,
  getVideoById,
  deleteVideo,
  updateVideo,
  streamVideo,
  getThumbnail,
} = require('../controllers/videoController');

const router = express.Router();

// All video routes require authentication
router.use(protect);

// Upload — editors and admins only
router.post('/upload', authorise('editor', 'admin'), upload.single('video'), uploadVideo);

// List videos (with filtering/pagination)
router.get('/', getVideos);

// Single video details
router.get('/:id', getVideoById);

// Stream video (HTTP range requests)
router.get('/:id/stream', streamVideo);

// Thumbnail
router.get('/:id/thumbnail', getThumbnail);

// Update metadata — editors and admins
router.patch('/:id', authorise('editor', 'admin'), updateVideo);

// Delete — editors (own) and admins
router.delete('/:id', authorise('editor', 'admin'), deleteVideo);

module.exports = router;
