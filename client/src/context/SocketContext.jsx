import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { apiFetch } from '../utils/api';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { accessToken, isAuthenticated, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [lastStatusUpdate, setLastStatusUpdate] = useState(null);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [{ id, ...toast }, ...prev].slice(0, 4));
      setTimeout(() => {
        dismissToast(id);
      }, 6000);
    },
    [dismissToast]
  );

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const res = await apiFetch('/notifications?limit=25');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Ignore transient errors during initial load
    }
  }, [isAuthenticated]);

  const markAsRead = useCallback(async (notificationId) => {
    const res = await apiFetch(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
    });
    setNotifications((prev) =>
      prev.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n))
    );
    setUnreadCount(res.data.unreadCount);
  }, []);

  const markAllAsRead = useCallback(async () => {
    await apiFetch('/notifications/read-all', { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications, user?._id]);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      setSocket(null);
      setConnected(false);
      return undefined;
    }

    const client = io(SOCKET_URL, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });

    client.on('connect', () => {
      setConnected(true);
    });

    client.on('disconnect', () => {
      setConnected(false);
    });

    client.on('notification:new', ({ notification }) => {
      if (!notification) return;
      setNotifications((prev) => {
        if (prev.some((n) => n._id === notification._id)) return prev;
        return [notification, ...prev];
      });
      setUnreadCount((prev) => prev + 1);
      pushToast({
        title: notification.title,
        message: notification.message,
        status: notification.status,
      });
    });

    client.on('application:statusUpdated', (payload) => {
      if (!payload) return;
      setLastStatusUpdate(payload);
    });

    setSocket(client);

    return () => {
      client.disconnect();
      setConnected(false);
    };
  }, [isAuthenticated, accessToken, pushToast]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        notifications,
        unreadCount,
        toasts,
        lastStatusUpdate,
        dismissToast,
        pushToast,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used inside a SocketProvider');
  }
  return ctx;
}
