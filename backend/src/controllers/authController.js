const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { query } = require('../config/database');
const logger = require('../utils/logger');

// Register user
exports.register = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array(),
                message: 'Validation failed: ' + errors.array().map(e => e.msg).join(', ')
            });
        }
        console.log('Registering user:', req.body.username);

        const { username, email, password, role, full_name } = req.body;

        // Check if user exists
        const existingUser = await query(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existingUser.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Username or email already exists'
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        // Insert user
        const result = await query(
            `INSERT INTO users (username, email, password_hash, role, full_name) 
       VALUES (?, ?, ?, ?, ?)`,
            [username, email, passwordHash, role || 'staff', full_name]
        );

        // Create audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, new_values) 
       VALUES (?, ?, ?, ?, ?)`,
            [result.insertId, 'CREATE', 'users', result.insertId,
            JSON.stringify({ username, email, role: role || 'staff' })]
        );

        // Generate JWT
        const token = jwt.sign(
            { userId: result.insertId, username, role: role || 'staff' },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '7d' }
        );

        logger.info(`User registered: ${username}`, { userId: result.insertId });

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            token,
            user: {
                id: result.insertId,
                username,
                email,
                role: role || 'staff',
                full_name
            }
        });
    } catch (error) {
        logger.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during registration'
        });
    }
};

// Login user
exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;

        // Find user
        const users = await query(
            `SELECT id, username, email, password_hash, role, full_name, is_active 
       FROM users WHERE username = ?`,
            [username]
        );

        if (users.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        const user = users[0];
        logger.info('Login attempt for user: %s', username);

        // Check if user is active
        if (!user.is_active) {
            logger.info('User is deactivated: %s', username);
            return res.status(403).json({
                success: false,
                message: 'Account is deactivated'
            });
        }

        // Verify password
        logger.info('Verifying password for: %s', username);
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        logger.info('Password valid: %s', isPasswordValid);

        if (!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Generate JWT
        const token = jwt.sign(
            { userId: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '7d' }
        );

        // Create audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, ip_address) 
       VALUES (?, ?, ?, ?, ?)`,
            [user.id, 'LOGIN', 'users', user.id, req.ip]
        );

        logger.info(`User logged in: ${username}`, { userId: user.id });

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                full_name: user.full_name
            }
        });
    } catch (error) {
        logger.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during login'
        });
    }
};

// Get current user
exports.getMe = async (req, res) => {
    try {
        const user = await query(
            `SELECT id, username, email, role, full_name, created_at 
       FROM users WHERE id = ?`,
            [req.user.id]
        );

        if (user.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            user: user[0]
        });
    } catch (error) {
        logger.error('Get user error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// Logout user
exports.logout = async (req, res) => {
    try {
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id) 
       VALUES (?, ?, ?, ?)`,
            [req.user.id, 'LOGOUT', 'users', req.user.id]
        );

        logger.info(`User logged out: ${req.user.username}`, { userId: req.user.id });

        res.json({
            success: true,
            message: 'Logged out successfully'
        });
    } catch (error) {
        logger.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during logout'
        });
    }
};