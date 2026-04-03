import { useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';

/**
 * Listens to Socket.io events for a specific video and returns
 * live progress, stage, status, and sensitivity result.
 * Re-subscribes automatically when the socket connects.
 */
const useVideoProgress = (videoId) => {
  const { socket } = useSocket();
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('Waiting...');
  const [status, setStatus] = useState('uploading');
  const [sensitivityResult, setSensitivityResult] = useState(null);

  useEffect(() => {
    // Wait until socket is connected and we have a videoId
    if (!socket || !videoId) return;

    const onProgress = (data) => {
      if (data.videoId !== videoId) return;
      setProgress(data.progress);
      setStage(data.stage);
      setStatus(data.status);
    };

    const onCompleted = (data) => {
      if (data.videoId !== videoId) return;
      setProgress(100);
      setStatus('completed');
      setStage('Analysis complete');
      setSensitivityResult(data.sensitivityResult);
    };

    const onFailed = (data) => {
      if (data.videoId !== videoId) return;
      setStatus('failed');
      setStage('Processing failed');
    };

    socket.on('video:progress', onProgress);
    socket.on('video:completed', onCompleted);
    socket.on('video:failed', onFailed);

    return () => {
      socket.off('video:progress', onProgress);
      socket.off('video:completed', onCompleted);
      socket.off('video:failed', onFailed);
    };
  }, [socket, videoId]); // re-runs when socket becomes available

  return { progress, stage, status, sensitivityResult };
};

export default useVideoProgress;
