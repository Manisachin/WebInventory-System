import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../Common/LoadingSpinner';

const PrivateRoute = ({ children, roles = [] }) => {
    const { isAuthenticated, user, loading } = useAuth();

    if (loading) {
        return <LoadingSpinner fullScreen />;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Check role-based access
    if (roles.length > 0 && user && !roles.includes(user.role)) {
        return <Navigate to="/unauthorized" replace />;
    }

    // Return the child or render the outlet for nested routes
    return children ? children : <Outlet />;
};

export default PrivateRoute;