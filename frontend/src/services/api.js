import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000, // 10 seconds
});

// Request interceptor
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor
api.interceptors.response.use(
    (response) => {
        return response.data;
    },
    (error) => {
        // Handle common errors
        if (error.response) {
            const { status } = error.response;

            switch (status) {
                case 401:
                    // Unauthorized - clear storage and redirect to login
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    window.location.href = '/login';
                    break;

                case 403:
                    // Forbidden
                    console.error('Access forbidden');
                    break;

                case 404:
                    // Not found
                    console.error('Resource not found');
                    break;

                case 500:
                    // Server error
                    console.error('Server error');
                    break;

                default:
                    console.error(`HTTP error ${status}`);
            }
        } else if (error.request) {
            // Network error
            console.error('Network error - please check your connection');
        } else {
            // Other errors
            console.error('Error:', error.message);
        }

        return Promise.reject(error);
    }
);

// Export API methods
export const authAPI = {
    login: (credentials) => api.post('/auth/login', credentials),
    register: (userData) => api.post('/auth/register', userData),
    logout: () => api.post('/auth/logout'),
    getMe: () => api.get('/auth/me'),
};

export const categoryAPI = {
    getCategories: () => api.get('/categories'),
    getCategory: (id) => api.get(`/categories/${id}`),
    createCategory: (data) => api.post('/categories', data),
    updateCategory: (id, data) => api.put(`/categories/${id}`, data),
    deleteCategory: (id) => api.delete(`/categories/${id}`),
};

export const productAPI = {
    getProducts: (params) => api.get('/products', { params }),
    getProduct: (id) => api.get(`/products/${id}`),
    createProduct: (data) => api.post('/products', data),
    updateProduct: (id, data) => api.put(`/products/${id}`, data),
    deleteProduct: (id) => api.delete(`/products/${id}`),
    getLowStock: () => api.get('/products/low-stock'),
    exportProducts: () => api.get('/products/export', { responseType: 'blob' }),
    importProducts: (formData) => api.post('/products/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
};

export const transactionAPI = {
    getTransactions: (params) => api.get('/transactions', { params }),
    createTransaction: (data) => api.post('/transactions', data),
    getTransaction: (id) => api.get(`/transactions/${id}`),
    getTransactionStats: () => api.get('/transactions/stats'),
    deleteTransaction: (id) => api.delete(`/transactions/${id}`),
    updateTransaction: (id, data) => api.put(`/transactions/${id}`, data),
};

export const dashboardAPI = {
    getStats: () => api.get('/dashboard/stats'),
    getMonthlyData: () => api.get('/dashboard/monthly'),
    getRecentTransactions: () => api.get('/dashboard/recent-transactions'),
    getCategoryDistribution: () => api.get('/dashboard/category-distribution'),
    triggerBackup: () => api.post('/dashboard/backup'),
};

export const userAPI = {
    getUsers: () => api.get('/users'),
    getUser: (id) => api.get(`/users/${id}`),
    createUser: (data) => api.post('/users', data),
    updateUser: (id, data) => api.put(`/users/${id}`, data),
    deleteUser: (id) => api.delete(`/users/${id}`),
    updateProfile: (data) => api.put('/users/profile', data),
};

export const reportAPI = {
    generateStockReport: (params) => api.get('/reports/stock', { params }),
    generateTransactionReport: (params) => api.get('/reports/transactions', { params }),
    generateSalesReport: (params) => api.get('/reports/sales', { params }),
    exportToExcel: (params) => api.get('/reports/export', {
        params,
        responseType: 'blob'
    }),
};

export default api;