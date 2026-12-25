import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Loading from '../components/Loading';
import ProtectedRoute from '../components/ProtectedRoute';
import RoleBasedRoute from '../components/RoleBasedRoute';
import DashboardLayout from '../layouts/DashboardLayout';
import MainLayout from '../layouts/MainLayout';

import Home from '../pages/Home';

const About = lazy(() => import('../pages/About'));
const Contact = lazy(() => import('../pages/Contact'));
const ExploreBooks = lazy(() => import('../pages/ExploreBooks'));
const FindNGOs = lazy(() => import('../pages/FindNGOs'));
const HowItWorks = lazy(() => import('../pages/HowItWorks'));
const ImpactStories = lazy(() => import('../pages/ImpactStories'));
const Login = lazy(() => import('../pages/Login'));
const NotFound = lazy(() => import('../pages/NotFound'));
const Register = lazy(() => import('../pages/Register'));

const AddBook = lazy(() => import('../pages/donor/AddBook'));
const DonationHistory = lazy(() => import('../pages/donor/DonationHistory'));
const DonorDashboard = lazy(() => import('../pages/donor/DonorDashboard'));
const DonorRequests = lazy(() => import('../pages/donor/DonorRequests'));
const MyBooks = lazy(() => import('../pages/donor/MyBooks'));

const BrowseBooks = lazy(() => import('../pages/ngo/BrowseBooks'));
const FavouriteBooks = lazy(() => import('../pages/ngo/FavouriteBooks'));
const MyRequests = lazy(() => import('../pages/ngo/MyRequests'));
const NGODashboard = lazy(() => import('../pages/ngo/NGODashboard'));
const NGOHistory = lazy(() => import('../pages/ngo/NGOHistory'));
const NGOProfile = lazy(() => import('../pages/ngo/NGOProfile'));

const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const ManageBooks = lazy(() => import('../pages/admin/ManageBooks'));
const ManageNGOs = lazy(() => import('../pages/admin/ManageNGOs'));
const ManageRequests = lazy(() => import('../pages/admin/ManageRequests'));
const ManageUsers = lazy(() => import('../pages/admin/ManageUsers'));
const NotificationsPage = lazy(() => import('../pages/shared/NotificationsPage'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loading message="Loading page..." />}>
      <Routes>
        {/* Public pages */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/explore-books" element={<ExploreBooks />} />
          <Route path="/find-ngos" element={<FindNGOs />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/impact-stories" element={<ImpactStories />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Protected role-based dashboards */}
        <Route element={<ProtectedRoute />}>
          {/* DONOR Portal */}
          <Route element={<RoleBasedRoute allowedRoles={['DONOR']} />}>
            <Route path="/donor" element={<DashboardLayout />}>
              <Route index element={<Navigate to="/donor/dashboard" replace />} />
              <Route path="dashboard" element={<DonorDashboard />} />
              <Route path="add-book" element={<AddBook />} />
              <Route path="my-books" element={<MyBooks />} />
              <Route path="requests" element={<DonorRequests />} />
              <Route path="history" element={<DonationHistory />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>
          </Route>

          {/* NGO Portal */}
          <Route element={<RoleBasedRoute allowedRoles={['NGO']} />}>
            <Route path="/ngo" element={<DashboardLayout />}>
              <Route index element={<Navigate to="/ngo/dashboard" replace />} />
              <Route path="dashboard" element={<NGODashboard />} />
              <Route path="profile" element={<NGOProfile />} />
              <Route path="browse-books" element={<BrowseBooks />} />
              <Route path="favourites" element={<FavouriteBooks />} />
              <Route path="my-requests" element={<MyRequests />} />
              <Route path="history" element={<NGOHistory />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>
          </Route>

          {/* ADMIN Portal */}
          <Route element={<RoleBasedRoute allowedRoles={['ADMIN']} />}>
            <Route path="/admin" element={<DashboardLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="ngos" element={<ManageNGOs />} />
              <Route path="users" element={<ManageUsers />} />
              <Route path="books" element={<ManageBooks />} />
              <Route path="requests" element={<ManageRequests />} />
              <Route path="notifications" element={<NotificationsPage />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
