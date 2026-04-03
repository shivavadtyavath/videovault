const fs = require('fs');
const path = require('path');
const Video = require('../models/Video');
const { processVideo } = require('../services/videoProcessor');

// POST /api/videos/upload
// Editors and admins can upload videos
const uploadVideo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No video file provided' });
    }

    const { title, description, category } = req.body;

    const video = await Video.create({
      title: title || req.file.originalname,
      description: description || '',
      category: category || 'Uncategorised',
      originalName: req.file.originalname,
      filename: req.file.filename,
      filepath: req.file.path,
      mimetype: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id,
      organisation: req.user.organisation,
      status: 'uploading',
      progress: 0,
    });

    // Kick off async processing pipeline — do NOT await, respond immediately
    const io = req.app.get('io');
    processVideo(video._id.toString(), io);

    res.status(201).json({
      success: true,
      message: 'Video uploaded successfully. Processing has started.',
      video: {
        id: video._id,
        title: video.title,
        status: video.status,
        progress: video.progress,
        createdAt: video.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/videos
// Returns videos scoped to the authenticated user's organisation
// Supports filtering by status, category, and search by title
const getVideos = async (req, res, next) => {
  try {
    const { status, category, search, sortBy = 'createdAt', order = 'desc', page = 1, limit = 12 } = req.query;

    // Build query — admins see all org videos, others see only their own
    const query = { organisation: req.user.organisation };
    if (req.user.role !== 'admin') {
      query.$or = [{ uploadedBy: req.user._id }, { sharedWith: req.user._id }];
    }

    if (status) query.status = status;
    if (category) query.category = category;
    if (search) query.title = { $regex: search, $options: 'i' };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sortOrder = order === 'asc' ? 1 : -1;

    const [videos, total] = await Promise.all([
      Video.find(query)
        .populate('uploadedBy', 'name email')
        .sort({ [sortBy]: sortOrder })
        .skip(skip)
        .limit(parseInt(limit)),
      Video.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: videos,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/videos/:id
const getVideoById = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.id).populate('uploadedBy', 'name email');

    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found' });
    }

    // Enforce tenant isolation — user must own or have shared access
    const isOwner = video.uploadedBy._id.toString() === req.user._id.toString();
    const isShared = video.sharedWith.some((id) => id.toString() === req.user._id.toString());
    const isAdmin = req.user.role === 'admin' && video.organisation === req.user.organisation;

    if (!isOwner && !isShared && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: video });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/videos/:id
const deleteVideo = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found' });
    }

    const isOwner = video.uploadedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorised to delete this video' });
    }

    // Remove file from disk
    if (fs.existsSync(video.filepath)) {
      fs.unlinkSync(video.filepath);
    }

    // Remove thumbnail if it exists
    if (video.thumbnail) {
      const thumbPath = path.join(process.env.UPLOAD_PATH || './uploads', video.thumbnail);
      if (fs.existsSync(thumbPath)) fs.unlinkSync(thumbPath);
    }

    await video.deleteOne();

    res.json({ success: true, message: 'Video deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/videos/:id
// Update title, description, category
const updateVideo = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found' });
    }

    const isOwner = video.uploadedBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorised to edit this video' });
    }

    const { title, description, category } = req.body;
    if (title) video.title = title;
    if (description !== undefined) video.description = description;
    if (category) video.category = category;

    await video.save();

    res.json({ success: true, data: video });
  } catch (error) {
    next(error);
  }
};

// GET /api/videos/:id/stream
// HTTP range request streaming — supports seek/scrub in the browser player
const streamVideo = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({ success: false, message: 'Video not found' });
    }

    // Only stream completed videos
    if (video.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Video is not ready for streaming yet' });
    }

    // Enforce access control
    const isOwner = video.uploadedBy.toString() === req.user._id.toString();
    const isShared = video.sharedWith.some((id) => id.toString() === req.user._id.toString());
    const isAdmin = req.user.role === 'admin' && video.organisation === req.user.organisation;

    if (!isOwner && !isShared && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    if (!fs.existsSync(video.filepath)) {
      return res.status(404).json({ success: false, message: 'Video file not found on server' });
    }

    const stat = fs.statSync(video.filepath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      // Parse Range header e.g. "bytes=0-1023"
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = end - start + 1;

      const fileStream = fs.createReadStream(video.filepath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': video.mimetype,
      });

      fileStream.pipe(res);
    } else {
      // No range header — send the whole file
      res.writeHead(200, {
        'Content-Length': fileSize,
        'Content-Type': video.mimetype,
        'Accept-Ranges': 'bytes',
      });
      fs.createReadStream(video.filepath).pipe(res);
    }
  } catch (error) {
    next(error);
  }
};

// GET /api/videos/:id/thumbnail
const getThumbnail = async (req, res, next) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video || !video.thumbnail) {
      return res.status(404).json({ success: false, message: 'Thumbnail not found' });
    }

    const thumbPath = path.join(process.env.UPLOAD_PATH || './uploads', video.thumbnail);
    if (!fs.existsSync(thumbPath)) {
      return res.status(404).json({ success: false, message: 'Thumbnail file not found' });
    }

    res.sendFile(path.resolve(thumbPath));
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadVideo, getVideos, getVideoById, deleteVideo, updateVideo, streamVideo, getThumbnail };
