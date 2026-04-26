import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { io as socketIOClient } from 'socket.io-client';
import { useAuth } from './auth';

const NotificationContext = createContext();

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export function NotificationProvider({ children }) {
  const { user, token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  const socketRef = useRef(null);
  const bookingUpdateCallbacksRef = useRef(new Set());
  const toastIdRef = useRef(0);

  function playNotificationSound() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 880;
      gain.gain.value = 0.07;
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.15);
    } catch {
      // Ignore browser audio restrictions
    }
  }

  function showToast(notification) {
    const id = ++toastIdRef.current;
    const toast = {
      id,
      title: notification.title,
      message: notification.message,
      type: notification.type
    };
    setToasts((current) => [...current, toast]);
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      setToasts((current) => current.filter((t) => t.id !== id));
    }, 5000);
  }

  function dismissToast(toastId) {
    setToasts((current) => current.filter((t) => t.id !== toastId));
  }

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${apiBaseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
        setUnreadCount(data.filter((n) => !n.read).length);
      }
    } catch (error) {
      console.error('Failed to fetch notifications:', error.message);
    }
  }, [token]);

  const markAsRead = useCallback(async (notificationId) => {
    if (!token) return;
    try {
      const response = await fetch(`${apiBaseUrl}/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        setNotifications((current) =>
          current.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error.message);
    }
  }, [token]);

  const markAllRead = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch(`${apiBaseUrl}/api/notifications/read-all`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        setNotifications((current) => current.map((n) => ({ ...n, read: true })));
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Failed to mark all as read:', error.message);
    }
  }, [token]);

  const deleteNotification = useCallback(async (notificationId) => {
    if (!token) return;
    try {
      const response = await fetch(`${apiBaseUrl}/api/notifications/${notificationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        setNotifications((current) => {
          const target = current.find((n) => n.id === notificationId);
          if (target && !target.read) {
            setUnreadCount((count) => Math.max(0, count - 1));
          }
          return current.filter((n) => n.id !== notificationId);
        });
      }
    } catch (error) {
      console.error('Failed to delete notification:', error.message);
    }
  }, [token]);

  // Register/unregister booking update listeners from pages
  const onBookingUpdate = useCallback((callback) => {
    bookingUpdateCallbacksRef.current.add(callback);
    return () => {
      bookingUpdateCallbacksRef.current.delete(callback);
    };
  }, []);

  useEffect(() => {
    if (!user || !token) {
      // Clean up if logged out
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setNotifications([]);
      setUnreadCount(0);
      setToasts([]);
      return;
    }

    // Fetch existing notifications on login
    fetchNotifications();

    // Connect socket
    const socket = socketIOClient(apiBaseUrl, {
      auth: { token }
    });

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
    });

    socket.on('new_notification', (notification) => {
      console.log('Received new_notification:', notification);
      setNotifications((current) => [notification, ...current]);
      setUnreadCount((count) => count + 1);
      playNotificationSound();
      showToast(notification);
    });

    socket.on('booking_update', (data) => {
      // Notify all registered callbacks (pages like BookingsPage, TrainerDashboard, etc.)
      for (const callback of bookingUpdateCallbacksRef.current) {
        try {
          callback(data);
        } catch (error) {
          console.error('Booking update callback error:', error);
        }
      }
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, token, fetchNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        toasts,
        fetchNotifications,
        markAsRead,
        markAllRead,
        deleteNotification,
        dismissToast,
        onBookingUpdate
      }}
    >
      {children}

      {/* Toast container */}
      {toasts.length > 0 && (
        <div className="notification-toast-container">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`notification-toast notification-toast-${toast.type || 'default'}`}
              onClick={() => dismissToast(toast.id)}
            >
              <div className="notification-toast-icon">
                {toast.type === 'booking_created' && '📩'}
                {toast.type === 'booking_accepted' && '✅'}
                {toast.type === 'booking_rejected' && '❌'}
                {toast.type === 'session_reminder' && '⏰'}
                {!['booking_created', 'booking_accepted', 'booking_rejected', 'session_reminder'].includes(toast.type) && '🔔'}
              </div>
              <div className="notification-toast-body">
                <strong>{toast.title}</strong>
                <p>{toast.message}</p>
              </div>
              <button
                className="notification-toast-close"
                onClick={(e) => {
                  e.stopPropagation();
                  dismissToast(toast.id);
                }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }

  return context;
}
