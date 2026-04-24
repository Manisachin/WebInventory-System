const { query } = require('../config/database');
const logger = require('../utils/logger');

// Get all categories
exports.getCategories = async (req, res) => {
    try {
        const categories = await query(
            `SELECT id, name, description, created_at 
             FROM categories 
             ORDER BY id DESC`
        );

        res.json({
            success: true,
            categories
        });
    } catch (error) {
        logger.error('Get categories error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching categories'
        });
    }
};

// Get single category
exports.getCategory = async (req, res) => {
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
        logger.error('Get category error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching category'
        });
    }
};

// Create category
exports.createCategory = async (req, res) => {
    try {
        const { name, description } = req.body;

        // Check if category name exists
        const existing = await query(
            'SELECT id FROM categories WHERE name = ?',
            [name]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Category name already exists'
            });
        }

        const result = await query(
            'INSERT INTO categories (name, description) VALUES (?, ?)',
            [name, description]
        );

        logger.info(`Category created: ${name}`, {
            categoryId: result.insertId,
            userId: req.user.id
        });

        res.status(201).json({
            success: true,
            message: 'Category created successfully',
            categoryId: result.insertId
        });
    } catch (error) {
        logger.error('Create category error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating category'
        });
    }
};

// Update category
exports.updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        const category = await query(
            'SELECT * FROM categories WHERE id = ?',
            [id]
        );

        if (category.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        await query(
            'UPDATE categories SET name = ?, description = ? WHERE id = ?',
            [name, description, id]
        );

        logger.info(`Category updated: ${id}`, {
            categoryId: id,
            userId: req.user.id
        });

        res.json({
            success: true,
            message: 'Category updated successfully'
        });
    } catch (error) {
        logger.error('Update category error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating category'
        });
    }
};

// Delete category
exports.deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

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

        logger.info(`Category deleted: ${id}`, {
            categoryId: id,
            userId: req.user.id
        });

        res.json({
            success: true,
            message: 'Category deleted successfully'
        });
    } catch (error) {
        logger.error('Delete category error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error deleting category'
        });
    }
};
