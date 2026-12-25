import { useEffect, useState } from 'react';
import { FaBell, FaCheck, FaCheckDouble } from 'react-icons/fa';
import { extractErrorMessage } from '../../api/axiosInstance';
import { getMyNotifications, markNotificationRead } from '../../api/userApi';
import EmptyState from '../../components/EmptyState';
import Loading from '../../components/Loading';
import { useToast } from '../../context/ToastContext';

export default function NotificationsPage() {
  const { toast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyAll, setBusyAll] = useState(false);

  const loadNotifications = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMyNotifications();
      setNotifications(data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      window.dispatchEvent(new Event('gyansetu:notifications-updated'));
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not mark notification as read.'));
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    setBusyAll(true);
    try {
      await Promise.all(unread.map((n) => markNotificationRead(n.id)));
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      window.dispatchEvent(new Event('gyansetu:notifications-updated'));
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Some notifications could not be updated.'));
    } finally {
      setBusyAll(false);
    }
  };

  if (loading) return <Loading message="Loading notifications..." />;

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible =
    filter === 'UNREAD' ? notifications.filter((n) => !n.read) : notifications;

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 className="fw-bold gs-text-primary mb-1 d-flex align-items-center gap-2">
            <FaBell className="gs-text-teal" size={20} />
            <span>Notifications</span>
            {unreadCount > 0 && (
              <span className="badge rounded-pill bg-danger fs-6">{unreadCount}</span>
            )}
          </h3>
          <p className="text-muted small mb-0">
            Real-time updates for NGO verification, book requests, approvals, and deliveries.
          </p>
        </div>
        <div className="d-flex gap-2">
          <div className="btn-group btn-group-sm" role="group">
            <button
              type="button"
              className={`btn ${filter === 'ALL' ? 'gs-btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setFilter('ALL')}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              className={`btn ${filter === 'UNREAD' ? 'gs-btn-primary' : 'btn-outline-secondary'}`}
              onClick={() => setFilter('UNREAD')}
            >
              Unread ({unreadCount})
            </button>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              className="btn gs-btn-accent btn-sm px-3"
              disabled={busyAll}
              onClick={handleMarkAllRead}
            >
              <FaCheckDouble className="me-1" />
              {busyAll ? 'Updating...' : 'Mark All Read'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-danger small">{error}</div>}

      {visible.length === 0 ? (
        <EmptyState
          icon={FaBell}
          title={filter === 'UNREAD' ? 'You are all caught up!' : 'No notifications yet'}
          description="Updates about requests, verification status, pickups, and deliveries will show up here automatically."
        />
      ) : (
        <div className="d-flex flex-column gap-2">
          {visible.map((n) => (
            <div
              key={n.id}
              className={`gs-card p-3 ${
                n.read ? 'opacity-75' : 'border-start border-4 border-info'
              }`}
            >
              <div className="d-flex justify-content-between align-items-start gap-3">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                    <strong className="gs-text-primary">{n.title}</strong>
                    {!n.read && (
                      <span className="badge gs-bg-teal-soft gs-text-teal">NEW</span>
                    )}
                    {n.notificationType && (
                      <span className="badge bg-light text-secondary border" style={{ fontSize: '0.68rem' }}>
                        {String(n.notificationType).replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                  <p className="small text-secondary mb-1">{n.message}</p>
                  <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                    {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                  </span>
                </div>
                {!n.read && (
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm flex-shrink-0"
                    onClick={() => handleMarkRead(n.id)}
                  >
                    <FaCheck className="me-1" size={11} />
                    Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
