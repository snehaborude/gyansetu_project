import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  FaArrowLeft,
  FaBell,
  FaBook,
  FaBookMedical,
  FaBuilding,
  FaChartLine,
  FaCheckCircle,
  FaClipboardList,
  FaHeart,
  FaHistory,
  FaInbox,
  FaSearch,
  FaUsers,
} from 'react-icons/fa';
import { getMyNotifications } from '../api/userApi';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const MENU_BY_ROLE = {
  DONOR: [
    { to: '/donor/dashboard', label: 'Overview', icon: FaChartLine, end: true },
    { to: '/donor/add-book', label: 'Donate a Book', icon: FaBookMedical },
    { to: '/donor/my-books', label: 'My Donated Books', icon: FaBook },
    { to: '/donor/requests', label: 'Incoming Requests', icon: FaInbox },
    { to: '/donor/history', label: 'Donation History', icon: FaHistory },
    { to: '/donor/notifications', label: 'Notifications', icon: FaBell, badge: true },
  ],
  NGO: [
    { to: '/ngo/dashboard', label: 'Overview', icon: FaChartLine, end: true },
    { to: '/ngo/profile', label: 'NGO Profile', icon: FaBuilding },
    { to: '/ngo/browse-books', label: 'Browse Books', icon: FaSearch },
    { to: '/ngo/favourites', label: 'Favourite Books', icon: FaHeart },
    { to: '/ngo/my-requests', label: 'My Requests', icon: FaClipboardList },
    { to: '/ngo/history', label: 'Donation History', icon: FaHistory },
    { to: '/ngo/notifications', label: 'Notifications', icon: FaBell, badge: true },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Overview', icon: FaChartLine, end: true },
    { to: '/admin/ngos', label: 'Verify NGOs', icon: FaCheckCircle },
    { to: '/admin/users', label: 'Manage Users', icon: FaUsers },
    { to: '/admin/books', label: 'Books & Categories', icon: FaBook },
    { to: '/admin/requests', label: 'Manage Requests', icon: FaClipboardList },
    { to: '/admin/notifications', label: 'Notifications', icon: FaBell, badge: true },
  ],
};

export default function DashboardLayout() {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const navItems = MENU_BY_ROLE[user?.role] || [];

  const fetchUnread = useCallback(async () => {
    try {
      const list = await getMyNotifications();
      setUnreadCount((list || []).filter((n) => !n.read).length);
    } catch {
      // Non-blocking badge refresh.
    }
  }, []);

  useEffect(() => {
    fetchUnread();
    const handler = () => fetchUnread();
    window.addEventListener('gyansetu:notifications-updated', handler);
    return () => window.removeEventListener('gyansetu:notifications-updated', handler);
  }, [fetchUnread]);

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar />
      <div className="d-flex flex-column flex-lg-row flex-grow-1 gs-dashboard-wrapper">
        <aside className="gs-sidebar p-3 d-flex flex-column">
          <div className="mb-3 pb-3 gs-sidebar-header">
            <span className="badge gs-bg-teal-soft gs-text-teal mb-2">
              {user?.role} PORTAL
            </span>
            <div className="fw-bold text-white text-truncate">{user?.fullName}</div>
            <div className="small text-light opacity-75 text-truncate">{user?.email}</div>
          </div>

          <nav className="d-flex flex-row flex-lg-column gap-1 flex-wrap mb-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={Boolean(item.end)}
                  className={({ isActive }) =>
                    `gs-sidebar-link ${isActive ? 'active' : ''}`
                  }
                >
                  <span className="d-inline-flex align-items-center gap-2">
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && unreadCount > 0 && (
                    <span className="badge rounded-pill bg-danger" style={{ fontSize: '0.68rem' }}>
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-auto pt-3 border-top border-secondary border-opacity-25 d-none d-lg-block">
            <Link
              to="/"
              className="small text-light opacity-75 text-decoration-none d-inline-flex align-items-center gap-2"
            >
              <FaArrowLeft size={11} />
              <span>Back to Public Website</span>
            </Link>
          </div>
        </aside>

        <main className="flex-grow-1 p-3 p-md-4 bg-light">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
