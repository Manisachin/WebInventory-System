import React, { createContext, useState, useContext, useEffect } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);
    const [permissions, setPermissions] = useState([]);

    // Initialize auth state
    useEffect(() => {
        const initializeAuth = async () => {
            const savedToken = localStorage.getItem('token');
            const savedUser = localStorage.getItem('user');

            if (savedToken && savedUser) {
                try {
                    // Verify token by fetching user data
                    const response = await api.get('/auth/me', {
                        headers: { Authorization: `Bearer ${savedToken}` }
                    });

                    if (response.success) {
                        setUser(JSON.parse(savedUser));
                        setToken(savedToken);
                        setPermissions(response.user.role === 'admin' ? ['admin'] : ['staff']);
                    } else {
                        localStorage.removeItem('token');
                        localStorage.removeItem('user');
                    }
                } catch (error) {
                    console.error('Auth initialization error:', error);
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                }
            }
            setLoading(false);
        };

        initializeAuth();
    }, []);

    // Login function
    const login = async (username, password) => {
        try {
            setLoading(true);
            const response = await api.post('/auth/login', { username, password });

            if (response.success) {
                const { token, user } = response;

                // Save to localStorage
                localStorage.setItem('token', token);
                localStorage.setItem('user', JSON.stringify(user));

                // Update state
                setToken(token);
                setUser(user);
                setPermissions(user.role === 'admin' ? ['admin'] : ['staff']);

                toast.success('Login successful!');
                return { success: true, user };
            }
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        } finally {
            setLoading(false);
        }
    };

    // Register function
    const register = async (userData) => {
        try {
            setLoading(true);
            const response = await api.post('/auth/register', userData);

            if (response.success) {
                toast.success('Registration successful!');
                return { success: true };
            }
        } catch (error) {
            const message = error.response?.data?.message || 'Registration failed';
            toast.error(message);
            return { success: false, error: message };
        } finally {
            setLoading(false);
        }
    };

    // Logout function
    const logout = async () => {
        try {
            if (token) {
                await api.post('/auth/logout', {}, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            }
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            // Clear everything
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
            setToken(null);
            setPermissions([]);
            toast.info('Logged out successfully');
        }
    };

    // Check if user has permission
    const hasPermission = (requiredPermission) => {
        if (!user) return false;
        if (user.role === 'admin') return true;
        return permissions.includes(requiredPermission);
    };

    // Update user profile
    const updateProfile = async (profileData) => {
        try {
            const response = await api.put('/users/profile', profileData);
            if (response.success) {
                const updatedUser = { ...user, ...profileData };
                setUser(updatedUser);
                localStorage.setItem('user', JSON.stringify(updatedUser));
                toast.success('Profile updated successfully');
                return { success: true };
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Update failed');
            return { success: false };
        }
    };

    const value = {
        user,
        token,
        loading,
        permissions,
        login,
        register,
        logout,
        hasPermission,
        updateProfile,
        isAuthenticated: !!user && !!token
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};