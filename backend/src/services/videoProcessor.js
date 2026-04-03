const Video = require('../models/Video');
const { extractMetadata, generateThumbnail, analyseContent } = require('./sensitivityService');
const path = require('path');

/**
 * Full video processing pipeline:
 * 1. Extract metadata (duration, resolution)
 * 2. Generate thumbnail
 * 3. Run sensitivity analysis with real-time Socket.io progress
 * 4. Persist final result and emit completed event
 */
const processVideo = async (videoId, io) => {
  let video;

  try {
    video = await Video.findById(videoId);
    if (!video) throw new Error('Video not found');

    // Helper — saves progress to DB and emits to user's socket room
    const emitProgress = async (progress, stage) => {
      video.progress = progress;
      video.status = 'analysing';
      await video.save();
      io.to(`user_${video.uploadedBy}`).emit('video:progress', {
        videoId: video._id,
        progress,
        stage,
        status: 'analysing',
      });
    };

    // Step 1 — mark as processing and notify client immediately
    video.status = 'processing';
    video.progress = 5;
    await video.save();
    io.to(`user_${video.uploadedBy}`).emit('video:progress', {
      videoId: video._id,
      progress: 5,
      stage: 'Starting processing pipeline',
      status: 'processing',
    });

    const uploadDir = process.env.UPLOAD_PATH || './uploads';

    // Step 2 — extract metadata (non-fatal if ffprobe unavailable)
    try {
      const metadata = await extractMetadata(video.filepath);
      video.duration = metadata.duration || 0;
      await video.save();
    } catch (e) {
      console.warn('[VideoProcessor] Metadata skipped:', e.message);
    }

    // Step 3 — generate thumbnail (non-fatal if ffmpeg unavailable)
    try {
      const thumbnailPath = await generateThumbnail(video.filepath, uploadDir);
      if (thumbnailPath) {
        video.thumbnail = path.basename(thumbnailPath);
        await video.save();
      }
    } catch (e) {
      console.warn('[VideoProcessor] Thumbnail skipped:', e.message);
    }

    // Step 4 — run sensitivity analysis (steps 10–95 emitted inside analyseContent)
    const sensitivityResult = await analyseContent(video, emitProgress);

    // Step 5 — persist final result FIRST, then emit 100% completed
    video.sensitivityResult = sensitivityResult;
    video.status = 'completed';
    video.progress = 100;
    video.errorMessage = null;
    await video.save();

    // Emit progress:100 so the bar fills
    io.to(`user_${video.uploadedBy}`).emit('video:progress', {
      videoId: video._id,
      progress: 100,
      stage: 'Analysis complete',
      status: 'completed',
    });

    // Small delay then emit the completed event with full result
    await new Promise((r) => setTimeout(r, 200));
    io.to(`user_${video.uploadedBy}`).emit('video:completed', {
      videoId: video._id,
      status: 'completed',
      sensitivityResult,
    });

    console.log(`[VideoProcessor] ${videoId} done — ${sensitivityResult.classification}`);

  } catch (error) {
    console.error(`[VideoProcessor] Failed ${videoId}:`, error.message);
    if (video) {
      video.status = 'failed';
      video.errorMessage = error.message;
      await video.save();
      io.to(`user_${video.uploadedBy}`).emit('video:failed', {
        videoId: video._id,
        status: 'failed',
        error: error.message,
      });
    }
  }
};

module.exports = { processVideo };
