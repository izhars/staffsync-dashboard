import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AdminContext, normalizeRole } from '../context/AdminContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { admin, loading } = useContext(AdminContext);

  // Show loading state while checking authentication
  if (loading) {
    return <div style={{ padding: '50px', textAlign: 'center' }}>Loading...</div>;
  }

  // If no admin is logged in, redirect to login
  if (!admin) {
    return <Navigate to="/" replace />;
  }

  // If allowedRoles is specified, check if user has permission
  const userRole = normalizeRole(admin.role);
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    // If platform superadmin, send them to the SaaS Head control plane
    if (userRole === 'platform_superadmin' || userRole === 'platform_admin') {
      return <Navigate to="/platform/overview" replace />;
    }
    // Customer tenant users go to the company HRMS dashboard
    return <Navigate to="/admin/dashboard" replace />;
  }

  // User is authenticated and has permission
  return children;
};

export default ProtectedRoute;
