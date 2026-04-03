import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  // Use state so consumers re-render when socket is ready
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!user) return;

    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

    const s = io(backendUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = s;

    s.on('connect', () => {
      console.log('[Socket.io] Connected:', s.id);
      setConnected(true);
      setSocket(s); // expose socket only after connected
      // Join user's private room for targeted progress events
      s.emit('join', user.id);
    });

    s.on('connect_error', (err) => {
      console.error('[Socket.io] Connection error:', err.message);
    });

    s.on('disconnect', (reason) => {
      console.log('[Socket.io] Disconnected:', reason);
      setConnected(false);
    });

    // Re-join room on reconnect
    s.on('reconnect', () => {
      s.emit('join', user.id);
    });

    return () => {
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
