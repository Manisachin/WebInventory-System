const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const { query } = require('../config/database');

// Get all users (Admin only)
router.get('/', auth, authorize('admin', 'staff'), async (req, res) => {
    try {
        const users = await query(`
      SELECT id, username, email, role, full_name, 
             created_at, updated_at, is_active
      FROM users
      ORDER BY created_at DESC
    `);

        res.json({
            success: true,
            users
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching users'
        });
    }
});

// Get single user
router.get('/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;

        // Admin and Staff can view other users, users can view their own profile
        if (req.user.role !== 'admin' && req.user.role !== 'staff' && req.user.id.toString() !== id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const users = await query(`
      SELECT id, username, email, role, full_name, 
             created_at, updated_at, is_active
      FROM users
      WHERE id = ?
    `, [id]);

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.json({
            success: true,
            user: users[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching user'
        });
    }
});

// Create user (Admin only)
router.post('/', auth, authorize('admin', 'staff'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { username, email, password, role, full_name } = req.body;

        // Check if user exists
        const existing = await query(
            'SELECT id FROM users WHERE username = ? OR email = ?',
            [username, email]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Username or email already exists'
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);

        const result = await query(
            `INSERT INTO users (username, email, password_hash, role, full_name) 
       VALUES (?, ?, ?, ?, ?)`,
            [username, email, passwordHash, role, full_name]
        );

        // Audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, new_values) 
       VALUES (?, ?, ?, ?, ?)`,
            [req.user.id, 'CREATE', 'users', result.insertId,
            JSON.stringify({ username, email, role, full_name })]
        );

        res.status(201).json({
            success: true,
            message: 'User created successfully',
            userId: result.insertId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error creating user'
        });
    }
});

// Update user
router.put('/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        // Check permissions
        // Check permissions: Admin and Staff can update anyone, users can update self
        if (req.user.role !== 'admin' && req.user.role !== 'staff' && req.user.id.toString() !== id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Get old user data
        const oldUsers = await query('SELECT * FROM users WHERE id = ?', [id]);
        if (oldUsers.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const oldUser = oldUsers[0];

        // Build update query
        const updateFields = [];
        const values = [];

        // Only admin and staff can change role
        if (updates.role && req.user.role !== 'admin' && req.user.role !== 'staff') {
            return res.status(403).json({
                success: false,
                message: 'Only admin can change user role'
            });
        }

        // Check username/email uniqueness if changing
        if (updates.username && updates.username !== oldUser.username) {
            const existing = await query(
                'SELECT id FROM users WHERE username = ? AND id != ?',
                [updates.username, id]
            );
            if (existing.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Username already exists'
                });
            }
            updateFields.push('username = ?');
            values.push(updates.username);
        }

        if (updates.email && updates.email !== oldUser.email) {
            const existing = await query(
                'SELECT id FROM users WHERE email = ? AND id != ?',
                [updates.email, id]
            );
            if (existing.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already exists'
                });
            }
            updateFields.push('email = ?');
            values.push(updates.email);
        }

        if (updates.full_name !== undefined) {
            updateFields.push('full_name = ?');
            values.push(updates.full_name);
        }

        if (updates.role !== undefined && (req.user.role === 'admin' || req.user.role === 'staff')) {
            updateFields.push('role = ?');
            values.push(updates.role);
        }

        if (updates.is_active !== undefined && (req.user.role === 'admin' || req.user.role === 'staff')) {
            updateFields.push('is_active = ?');
            values.push(updates.is_active);
        }

        if (updates.password) {
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash(updates.password, salt);
            updateFields.push('password_hash = ?');
            values.push(passwordHash);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No updates provided'
            });
        }

        values.push(id);
        const queryStr = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
        await query(queryStr, values);

        // Audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values) 
       VALUES (?, ?, ?, ?, ?, ?)`,
            [req.user.id, 'UPDATE', 'users', id,
            JSON.stringify(oldUser), JSON.stringify(updates)]
        );

        res.json({
            success: true,
            message: 'User updated successfully'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error updating user'
        });
    }
});

// Delete user (Admin only)
router.delete('/:id', auth, authorize('admin', 'staff'), async (req, res) => {
    try {
        const { id } = req.params;

        // Prevent deleting own account
        if (req.user.id.toString() === id) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete your own account'
            });
        }

        // Get user data for audit log
        const users = await query('SELECT * FROM users WHERE id = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        await query('DELETE FROM users WHERE id = ?', [id]);

        // Audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values) 
       VALUES (?, ?, ?, ?, ?)`,
            [req.user.id, 'DELETE', 'users', id, JSON.stringify(users[0])]
        );

        res.json({
            success: true,
            message: 'User deleted successfully'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting user'
        });
    }
});

// Update profile (current user)
router.put('/profile/update', auth, async (req, res) => {
    try {
        const { full_name, email, current_password, new_password } = req.body;
        const userId = req.user.id;

        const updateFields = [];
        const values = [];

        if (full_name !== undefined) {
            updateFields.push('full_name = ?');
            values.push(full_name);
        }

        if (email !== undefined && email !== req.user.email) {
            // Check if email exists
            const existing = await query(
                'SELECT id FROM users WHERE email = ? AND id != ?',
                [email, userId]
            );
            if (existing.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already exists'
                });
            }
            updateFields.push('email = ?');
            values.push(email);
        }

        if (new_password) {
            if (!current_password) {
                return res.status(400).json({
                    success: false,
                    message: 'Current password is required to set new password'
                });
            }

            // Verify current password
            const users = await query(
                'SELECT password_hash FROM users WHERE id = ?',
                [userId]
            );

            const isMatch = await bcrypt.compare(current_password, users[0].password_hash);
            if (!isMatch) {
                return res.status(400).json({
                    success: false,
                    message: 'Current password is incorrect'
                });
            }

            // Hash new password
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash(new_password, salt);
            updateFields.push('password_hash = ?');
            values.push(passwordHash);
        }

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No updates provided'
            });
        }

        values.push(userId);
        const queryStr = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
        await query(queryStr, values);

        // Get updated user
        const updatedUsers = await query(
            'SELECT id, username, email, role, full_name FROM users WHERE id = ?',
            [userId]
        );

        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: updatedUsers[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error updating profile'
        });
    }
});

module.exports = router;