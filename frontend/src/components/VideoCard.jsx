import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Badge from './ui/Badge';
import ProgressBar from './ui/ProgressBar';
import useVideoProgress from '../hooks/useVideoProgress';
import api from '../services/api';

const formatSize = (bytes) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDuration = (secs) => {
  if (!secs) return '--:--';
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const PROCESSING_STATUSES = ['uploading', 'processing', 'analysing'];

const VideoCard = ({ video: initialVideo, onDelete }) => {
  const [video, setVideo] = useState(initialVideo);
  const isProcessing = PROCESSING_STATUSES.includes(video.status);

  // Live Socket.io progress
  const { progress, stage, status: liveStatus, sensitivityResult } = useVideoProgress(
    isProcessing ? video._id : null
  );

  // Poll DB every 3s as fallback if socket events are missed
  useEffect(() => {
    if (!isProcessing) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/videos/${video._id}`);
        const updated = res.data.data;
        if (!PROCESSING_STATUSES.includes(updated.status)) {
          setVideo(updated);
          clearInterval(interval);
        }
      } catch (e) {
        // ignore polling errors
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [video._id, isProcessing]);

  // When socket says completed, update local video state
  useEffect(() => {
    if (liveStatus === 'completed' && sensitivityResult) {
      setVideo((prev) => ({
        ...prev,
        status: 'completed',
        progress: 100,
        sensitivityResult,
      }));
    }
    if (liveStatus === 'failed') {
      setVideo((prev) => ({ ...prev, status: 'failed' }));
    }
  }, [liveStatus, sensitivityResult]);

  const currentStatus = isProcessing ? (liveStatus || video.status) : video.status;
  const currentProgress = isProcessing ? progress : video.progress;
  const classification =
    video.sensitivityResult?.classification ||
    sensitivityResult?.classification ||
    'pending';

  return (
    <div className="bg-gray-800 rounded-xl overflow-hidden border border-gray-700 hover:border-brand-500 transition-all group">
      {/* Thumbnail */}
      <div className="relative aspect-video bg-gray-900 flex items-center justify-center overflow-hidden">
        {video.thumbnail ? (
          <img
            src={`/uploads/${video.thumbnail}`}
            alt={video.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-4xl text-gray-600">🎬</span>
        )}
        {currentStatus === 'completed' && (
          <Link
            to={`/watch/${video._id}`}
            className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <span className="text-white text-5xl">▶</span>
          </Link>
        )}
        <div className="absolute top-2 right-2">
          <Badge label={classification} type={classification} />
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="text-white font-semibold text-sm truncate mb-1">{video.title}</h3>
        <div className="flex items-center gap-2 text-xs text-gray-400 mb-3">
          <span>{formatSize(video.size)}</span>
          <span>•</span>
          <span>{formatDuration(video.duration)}</span>
          <span>•</span>
          <span className="capitalize">{video.category}</span>
        </div>

        {/* Live progress bar */}
        {isProcessing && (
          <div className="mb-3">
            <ProgressBar progress={currentProgress} label={stage} />
          </div>
        )}

        <div className="flex items-center justify-between">
          <Badge label={currentStatus} type={currentStatus} />
          <div className="flex gap-2">
            {currentStatus === 'completed' && (
              <Link
                to={`/watch/${video._id}`}
                className="text-xs bg-brand-600 hover:bg-brand-700 text-white px-3 py-1 rounded-lg"
              >
                Watch
              </Link>
            )}
            <button
              onClick={() => onDelete(video._id)}
              className="text-xs bg-gray-700 hover:bg-red-800 text-gray-300 hover:text-white px-3 py-1 rounded-lg"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoCard;
