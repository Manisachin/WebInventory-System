const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const { validationResult } = require('express-validator');
const { query } = require('../config/database');

// Get all categories
router.get('/', auth, async (req, res) => {
    try {
        const categories = await query(
            'SELECT * FROM categories ORDER BY name ASC'
        );

        res.json({
            success: true,
            categories
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching categories'
        });
    }
});

// Get single category
router.get('/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;

        const categories = await query(
            'SELECT * FROM categories WHERE id = ?',
            [id]
        );

        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            category: categories[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching category'
        });
    }
});

// Create category (Admin only)
router.post('/', auth, authorize('admin', 'staff'), async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, description } = req.body;

        // Check if category exists
        const existing = await query(
            'SELECT id FROM categories WHERE name = ?',
            [name]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Category already exists'
            });
        }

        const result = await query(
            'INSERT INTO categories (name, description) VALUES (?, ?)',
            [name, description]
        );

        // Audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, new_values) 
       VALUES (?, ?, ?, ?, ?)`,
            [req.user.id, 'CREATE', 'categories', result.insertId,
            JSON.stringify({ name, description })]
        );

        res.status(201).json({
            success: true,
            message: 'Category created successfully',
            categoryId: result.insertId
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error creating category'
        });
    }
});

// Update category (Admin only)
router.put('/:id', auth, authorize('admin', 'staff'), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        // Check if category exists
        const categories = await query(
            'SELECT * FROM categories WHERE id = ?',
            [id]
        );

        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        await query(
            'UPDATE categories SET name = ?, description = ? WHERE id = ?',
            [name, description, id]
        );

        // Audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, new_values) 
       VALUES (?, ?, ?, ?, ?)`,
            [req.user.id, 'UPDATE', 'categories', id,
            JSON.stringify({ name, description })]
        );

        res.json({
            success: true,
            message: 'Category updated successfully'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error updating category'
        });
    }
});

// Delete category (Admin only)
router.delete('/:id', auth, authorize('admin', 'staff'), async (req, res) => {
    try {
        const { id } = req.params;

        // Check if category exists
        const categories = await query(
            'SELECT * FROM categories WHERE id = ?',
            [id]
        );

        if (categories.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        // Check if category has products
        const products = await query(
            'SELECT COUNT(*) as count FROM products WHERE category_id = ?',
            [id]
        );

        if (products[0].count > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete category with existing products'
            });
        }

        await query('DELETE FROM categories WHERE id = ?', [id]);

        // Audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values) 
       VALUES (?, ?, ?, ?, ?)`,
            [req.user.id, 'DELETE', 'categories', id,
            JSON.stringify(categories[0])]
        );

        res.json({
            success: true,
            message: 'Category deleted successfully'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting category'
        });
    }
});

module.exports = router;