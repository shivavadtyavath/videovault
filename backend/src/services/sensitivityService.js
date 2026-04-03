const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');

// Resolve ffmpeg binary paths — go up 3 levels from backend/src/services to project root
const projectRoot = path.resolve(__dirname, '..', '..', '..');
const localFfmpegBin = path.join(projectRoot, 'ffmpeg-8.1-essentials_build', 'bin');

const ffmpegPath = process.env.FFMPEG_PATH || path.join(localFfmpegBin, 'ffmpeg.exe');
const ffprobePath = process.env.FFPROBE_PATH || path.join(localFfmpegBin, 'ffprobe.exe');

if (fs.existsSync(ffmpegPath)) {
  ffmpeg.setFfmpegPath(ffmpegPath);
  console.log('[FFmpeg] Using:', ffmpegPath);
}
if (fs.existsSync(ffprobePath)) {
  ffmpeg.setFfprobePath(ffprobePath);
  console.log('[FFmpeg] ffprobe:', ffprobePath);
}

// Sensitive keywords that trigger a flagged classification
const SENSITIVE_KEYWORDS = ['violence', 'adult', 'explicit', 'nsfw', 'gore', 'hate', 'abuse'];

// Extract video metadata via ffprobe — returns safe defaults if unavailable
const extractMetadata = (filepath) => {
  return new Promise((resolve) => {
    try {
      ffmpeg.ffprobe(filepath, (err, metadata) => {
        if (err) {
          console.warn('[SensitivityService] ffprobe unavailable, using defaults');
          return resolve({ duration: 0, width: 0, height: 0, codec: 'unknown' });
        }
        const videoStream = metadata.streams?.find((s) => s.codec_type === 'video');
        resolve({
          duration: metadata.format?.duration || 0,
          width: videoStream?.width || 0,
          height: videoStream?.height || 0,
          codec: videoStream?.codec_name || 'unknown',
          bitrate: metadata.format?.bit_rate || 0,
          size: metadata.format?.size || 0,
        });
      });
    } catch (e) {
      console.warn('[SensitivityService] ffprobe error, using defaults:', e.message);
      resolve({ duration: 0, width: 0, height: 0, codec: 'unknown' });
    }
  });
};

// Generate thumbnail at 2s mark — silently skips if ffmpeg unavailable
const generateThumbnail = (filepath, outputDir) => {
  return new Promise((resolve) => {
    try {
      const thumbnailName = `thumb_${path.basename(filepath, path.extname(filepath))}.jpg`;
      const thumbnailPath = path.join(outputDir, thumbnailName);
      ffmpeg(filepath)
        .screenshots({ timestamps: ['2'], filename: thumbnailName, folder: outputDir, size: '320x?' })
        .on('end', () => resolve(thumbnailPath))
        .on('error', (err) => {
          console.warn('[SensitivityService] Thumbnail failed:', err.message);
          resolve(null);
        });
    } catch (e) {
      console.warn('[SensitivityService] ffmpeg unavailable for thumbnails:', e.message);
      resolve(null);
    }
  });
};

/**
 * Core sensitivity analysis — heuristic simulation with fast step delays.
 * onProgress(progress, label) is called for steps 10–95 only.
 * The caller handles the final 100% after persisting results.
 */
const analyseContent = async (video, onProgress) => {
  // Steps go up to 95 — caller emits 100 after saving results
  const steps = [
    { progress: 10, label: 'Validating file integrity',       delay: 300 },
    { progress: 25, label: 'Extracting video metadata',       delay: 300 },
    { progress: 45, label: 'Scanning audio track',            delay: 400 },
    { progress: 65, label: 'Analysing visual frames',         delay: 400 },
    { progress: 80, label: 'Running content classifier',      delay: 300 },
    { progress: 95, label: 'Compiling sensitivity report',    delay: 200 },
  ];

  for (const step of steps) {
    await new Promise((r) => setTimeout(r, step.delay));
    await onProgress(step.progress, step.label);
  }

  // Heuristic classification
  const nameLower = video.originalName.toLowerCase();
  const titleLower = (video.title || '').toLowerCase();
  const flaggedByName = SENSITIVE_KEYWORDS.some(
    (kw) => nameLower.includes(kw) || titleLower.includes(kw)
  );
  const randomFlag = Math.random() < 0.15;
  const isFlagged = flaggedByName || randomFlag;

  const flags = [];
  if (flaggedByName) flags.push('Sensitive keyword detected in filename/title');
  if (randomFlag && !flaggedByName) flags.push('Automated content classifier flagged this video');

  return {
    classification: isFlagged ? 'flagged' : 'safe',
    confidence: isFlagged
      ? 0.72 + Math.random() * 0.25
      : 0.85 + Math.random() * 0.14,
    flags,
    analysedAt: new Date(),
  };
};

module.exports = { extractMetadata, generateThumbnail, analyseContent };
