import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import Badge from '../components/ui/Badge';
import Spinner from '../components/ui/Spinner';

// Format seconds to mm:ss
const fmt = (s) => {
  if (!s) return '0:00';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
};

const WatchPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const [video, setVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/videos/${id}`)
      .then((res) => setVideo(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load video'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="min-h-screen bg-gray-950 flex items-center justify-center"><Spinner size="lg" /></div>;
  if (error) return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-center">
        <p className="text-red-400 text-lg mb-4">{error}</p>
        <button onClick={() => navigate('/dashboard')} className="text-brand-500 hover:underline text-sm">Back to Library</button>
      </div>
    </div>
  );

  const classification = video.sensitivityResult?.classification || 'pending';
  const token = localStorage.getItem('vv_token');

  return (
    <div className="min-h-screen bg-gray-950 px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate('/dashboard')} className="text-gray-400 hover:text-white text-sm mb-4 flex items-center gap-1">
          ← Back to Library
        </button>

        {/* Video Player — streams via HTTP range requests */}
        <div className="bg-black rounded-xl overflow-hidden mb-6 aspect-video">
          {video.status === 'completed' ? (
            <video
              ref={videoRef}
              controls
              className="w-full h-full"
              // The stream endpoint handles range requests for seek support
              src={`/api/videos/${id}/stream`}
            >
              Your browser does not support the video tag.
            </video>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-center">
                <Spinner size="lg" />
                <p className="text-gray-400 text-sm mt-3">Video is still processing...</p>
              </div>
            </div>
          )}
        </div>

        {/* Video info */}
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-start justify-between gap-4 mb-4">
            <h1 className="text-white text-xl font-bold">{video.title}</h1>
            <div className="flex gap-2 shrink-0">
              <Badge label={video.status} type={video.status} />
              <Badge label={classification} type={classification} />
            </div>
          </div>

          {video.description && (
            <p className="text-gray-400 text-sm mb-4">{video.description}</p>
          )}

          {/* Metadata grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div className="bg-gray-800 rounded-lg p-3">
              <p className="text-gray-500 text-xs mb-1">Duration</p>
              <p className="text-white font-medium">{fmt(video.duration)}</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-3">
              <p className="text-gray-500 text-xs mb-1">File Size</p>
              <p className="text-white font-medium">{(video.size / (1024 * 1024)).toFixed(1)} MB</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-3">
              <p className="text-gray-500 text-xs mb-1">Category</p>
              <p className="text-white font-medium">{video.category}</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-3">
              <p className="text-gray-500 text-xs mb-1">Uploaded</p>
              <p className="text-white font-medium">{new Date(video.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          {/* Sensitivity analysis result */}
          {video.sensitivityResult?.classification !== 'pending' && (
            <div className={`mt-4 rounded-lg p-4 border ${
              classification === 'safe'
                ? 'bg-green-900/30 border-green-700'
                : 'bg-red-900/30 border-red-700'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">{classification === 'safe' ? '✅' : '🚩'}</span>
                <p className="text-white font-medium capitalize">
                  Content classified as: {classification}
                </p>
                <span className="text-xs text-gray-400 ml-auto">
                  Confidence: {(video.sensitivityResult.confidence * 100).toFixed(0)}%
                </span>
              </div>
              {video.sensitivityResult.flags?.length > 0 && (
                <ul className="text-sm text-gray-300 list-disc list-inside">
                  {video.sensitivityResult.flags.map((f, i) => <li key={i}>{f}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WatchPage;
