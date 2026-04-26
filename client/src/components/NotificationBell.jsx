import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trash2, X } from 'lucide-react';
import { useNotifications } from '../context/notification';
import { useAuth } from '../context/auth';

function timeAgo(dateString) {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}

function getNotificationIcon(type) {
  switch (type) {
    case 'booking_created':
      return { emoji: '📩', color: '#3b82f6' };
    case 'booking_accepted':
      return { emoji: '✅', color: '#22c55e' };
    case 'booking_rejected':
      return { emoji: '❌', color: '#ef4444' };
    case 'session_reminder':
      return { emoji: '⏰', color: '#f59e0b' };
    default:
      return { emoji: '🔔', color: '#6b7280' };
  }
}

export default function NotificationBell() {
  const { user } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllRead, deleteNotification } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  if (!user) return null;

  function handleNotificationClick(notification) {
    if (!notification.read) {
      markAsRead(notification.id);
    }

    const role = user?.role;
    if (notification.type === 'booking_created') {
      if (role === 'trainer') navigate('/trainer-dashboard');
      else if (role === 'expert') navigate('/expert-dashboard');
      else navigate('/bookings'); // User confirmation notification
    } else if (notification.type === 'booking_accepted' || notification.type === 'booking_rejected') {
      navigate('/bookings');
    } else if (notification.type === 'session_reminder') {
      if (role === 'user') navigate('/bookings');
      else if (role === 'trainer') navigate('/trainer-dashboard');
      else if (role === 'expert') navigate('/expert-dashboard');
    }

    setIsOpen(false);
  }

  return (
    <div className="notification-bell-wrapper" ref={panelRef}>
      <button
        type="button"
        className="btn btn-link notification-bell-btn"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        aria-label="Notifications"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div className="notification-panel">
          <div className="notification-panel-header">
            <h6 className="mb-0">Notifications</h6>
            <div className="d-flex gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary notification-header-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    markAllRead();
                  }}
                  title="Mark all as read"
                >
                  <CheckCheck size={14} />
                </button>
              )}
              <button
                type="button"
                className="btn btn-sm btn-outline-secondary notification-header-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                }}
                title="Close"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="notification-panel-body">
            {notifications.length === 0 && (
              <div className="notification-empty">
                <Bell size={32} className="text-secondary mb-2" />
                <p className="mb-0 text-secondary small">No notifications yet</p>
              </div>
            )}

            {notifications.map((notification) => {
              const icon = getNotificationIcon(notification.type);
              return (
                <div
                  key={notification.id}
                  className={`notification-item ${!notification.read ? 'notification-unread' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="notification-item-icon" style={{ color: icon.color }}>
                    {icon.emoji}
                  </div>
                  <div className="notification-item-content">
                    <p className="notification-item-title">{notification.title}</p>
                    <p className="notification-item-message">{notification.message}</p>
                    <span className="notification-item-time">{timeAgo(notification.createdAt)}</span>
                  </div>
                  <div className="notification-item-actions">
                    {!notification.read && (
                      <button
                        type="button"
                        className="btn btn-sm notification-action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notification.id);
                        }}
                        title="Mark as read"
                      >
                        <Check size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm notification-action-btn notification-delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(notification.id);
                      }}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
