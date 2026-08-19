import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

// 连接地址优先级：VITE_SOCKET_URL > VITE_API_BASE_URL > 同源（生产走 Nginx 代理 /socket.io/）
const DEFAULT_SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  '';

const useSocket = (url = DEFAULT_SOCKET_URL) => {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);

  const connect = useCallback(() => {
    if (!socketRef.current) {
      socketRef.current = io(url, {
        transports: ['websocket'],
        withCredentials: true,
        // 显式配置断线重连（默认 10 次尝试，指数退避）
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      });

      socketRef.current.on('connect', () => {
        console.log('Socket connected');
        setIsConnected(true);
      });

      socketRef.current.on('disconnect', () => {
        console.log('Socket disconnected');
        setIsConnected(false);
      });

      socketRef.current.on('newMessage', (message) => {
        setMessages((prev) => [...prev, message]);
      });

      socketRef.current.on('submissionUpdated', (data) => {
        console.log('Submission updated:', data);
      });

      socketRef.current.on('applicationSubmitted', (data) => {
        console.log('Application submitted:', data);
      });
    }
  }, [url]);

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  const joinProject = useCallback((projectId) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('joinProject', { projectId });
    }
  }, [isConnected]);

  const leaveProject = useCallback((projectId) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('leaveProject', { projectId });
    }
  }, [isConnected]);

  const sendMessage = useCallback((projectId, message) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('sendMessage', { projectId, message });
    }
  }, [isConnected]);

  const getHistory = useCallback((projectId) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('getHistory', { projectId }, (history) => {
        if (Array.isArray(history)) {
          setMessages(history);
        }
      });
    }
  }, [isConnected]);

  useEffect(() => {
    connect();

    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  return {
    socket: socketRef.current,
    isConnected,
    messages,
    joinProject,
    leaveProject,
    sendMessage,
    getHistory,
  };
};

export default useSocket;
