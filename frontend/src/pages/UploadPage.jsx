import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import ProgressBar from '../components/ui/ProgressBar';

const ACCEPTED_TYPES = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime', 'video/x-msvideo'];
const MAX_SIZE_MB = 500;

const UploadPage = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', category: '' });
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const validateFile = (f) => {
    if (!ACCEPTED_TYPES.includes(f.type)) {
      return 'Only video files are accepted (MP4, WebM, OGG, MOV, AVI)';
    }
    if (f.size > MAX_SIZE_MB * 1024 * 1024) {
      return `File size must be under ${MAX_SIZE_MB}MB`;
    }
    return null;
  };

  const handleFileSelect = (f) => {
    const err = validateFile(f);
    if (err) { setError(err); return; }
    setError('');
    setFile(f);
    // Pre-fill title from filename
    if (!form.title) {
      setForm((prev) => ({ ...prev, title: f.name.replace(/\.[^/.]+$/, '') }));
    }
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFileSelect(dropped);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) { setError('Please select a video file'); return; }

    setUploading(true);
    setError('');

    const data = new FormData();
    data.append('video', file);
    data.append('title', form.title || file.name);
    data.append('description', form.description);
    data.append('category', form.category || 'Uncategorised');

    try {
      const res = await api.post('/videos/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
        // Track upload progress via axios onUploadProgress
        onUploadProgress: (evt) => {
          const pct = Math.round((evt.loaded * 100) / evt.total);
          setUploadProgress(pct);
        },
      });

      // Navigate to dashboard — the video card will show live processing progress
      navigate('/dashboard', { state: { newVideoId: res.data.video.id } });
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Please try again.');
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 px-4 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-white text-2xl font-bold mb-2">Upload Video</h1>
        <p className="text-gray-400 text-sm mb-8">Your video will be automatically analysed for content sensitivity after upload.</p>

        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-300 text-sm px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
              dragOver ? 'border-brand-500 bg-brand-500/10' : 'border-gray-700 hover:border-gray-500 bg-gray-900'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => e.target.files[0] && handleFileSelect(e.target.files[0])}
            />
            {file ? (
              <div>
                <p className="text-green-400 text-lg mb-1">✓ {file.name}</p>
                <p className="text-gray-400 text-sm">{(file.size / (1024 * 1024)).toFixed(1)} MB</p>
              </div>
            ) : (
              <div>
                <p className="text-4xl mb-3">🎬</p>
                <p className="text-white font-medium">Drag & drop your video here</p>
                <p className="text-gray-400 text-sm mt-1">or click to browse — MP4, WebM, MOV, AVI up to 500MB</p>
              </div>
            )}
          </div>

          {/* Metadata fields */}
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Title <span className="text-red-400">*</span></label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-brand-500"
                placeholder="Video title"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-brand-500 resize-none"
                placeholder="Optional description..."
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-brand-500"
                placeholder="e.g. Tutorial, Marketing, Training"
              />
            </div>
          </div>

          {/* Upload progress */}
          {uploading && (
            <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
              <ProgressBar progress={uploadProgress} label="Uploading to server..." />
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="flex-1 bg-gray-800 hover:bg-gray-700 text-white py-3 rounded-xl text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white py-3 rounded-xl text-sm font-medium"
            >
              {uploading ? 'Uploading...' : 'Upload & Analyse'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadPage;
