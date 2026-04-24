const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const { validationResult } = require('express-validator');
const { query, withTransaction } = require('../config/database');
const { check } = require('express-validator');
const logger = require('../utils/logger');

// Validation middleware
const transactionValidation = [
    check('product_id', 'Product ID is required').isInt(),
    check('quantity', 'Quantity must be a positive integer').isInt({ min: 1 }),
    check('transaction_type', 'Transaction type must be IN or OUT').isIn(['IN', 'OUT']),
    check('reference_no').optional().isString()
];

// Get all transactions with pagination
router.get('/', auth, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const type = req.query.type || '';
        const startDate = req.query.startDate || '';
        const endDate = req.query.endDate || '';

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (type) {
            whereClause += ' AND t.transaction_type = ?';
            params.push(type);
        }

        if (startDate) {
            whereClause += ' AND DATE(t.transaction_date) >= ?';
            params.push(startDate);
        }

        if (endDate) {
            whereClause += ' AND DATE(t.transaction_date) <= ?';
            params.push(endDate);
        }

        // Get total count
        const countQuery = `
      SELECT COUNT(*) as total 
      FROM transactions t
      ${whereClause}
    `;
        const countResult = await query(countQuery, params);
        const total = countResult[0].total;
        const totalPages = Math.ceil(total / limit);

        // Get transactions
        const transactionsQuery = `
      SELECT t.*, 
             p.name as product_name,
             p.sku as product_sku,
             u.username as user_name,
             u.full_name as user_full_name
      FROM transactions t
      LEFT JOIN products p ON t.product_id = p.id
      LEFT JOIN users u ON t.user_id = u.id
      ${whereClause}
      ORDER BY t.transaction_date DESC
      LIMIT ? OFFSET ?
    `;

        params.push(limit, offset);
        const transactions = await query(transactionsQuery, params);

        res.json({
            success: true,
            transactions,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching transactions'
        });
    }
});

// Create transaction
router.post('/', auth, transactionValidation, async (req, res) => {
    logger.info('Received POST /transactions with body: %o', req.body);
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const errArray = errors.array();
            logger.warn('Validation errors for /transactions: %o', errArray);
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errArray
            });
        }

        const {
            product_id,
            quantity,
            transaction_type,
            notes,
            reference_no
        } = req.body;

        // Create transaction using withTransaction for atomicity and connection persistence
        const resultData = await withTransaction(async (connection) => {
            logger.info('Starting transaction for product_id: %s', product_id);

            // Get current stock
            const [products] = await connection.query(
                'SELECT current_stock, name FROM products WHERE id = ? FOR UPDATE',
                [product_id]
            );

            if (!products || products.length === 0) {
                console.error('Product not found:', product_id);
                throw new Error('Product not found');
            }

            const product = products[0];
            logger.info('Current stock for %s: %s', product.name, product.current_stock);

            let newStock;
            if (transaction_type === 'IN') {
                newStock = Number(product.current_stock) + Number(quantity);
            } else if (transaction_type === 'OUT') {
                if (Number(product.current_stock) < Number(quantity)) {
                    throw new Error(`Insufficient stock. Available: ${product.current_stock}`);
                }
                newStock = Number(product.current_stock) - Number(quantity);
            } else {
                throw new Error('Invalid transaction type');
            }

            logger.info('Calculating new stock: %s', newStock);

            // Update product stock
            logger.info('📝 Updating product stock to: %s', newStock);
            await connection.query(
                'UPDATE products SET current_stock = ? WHERE id = ?',
                [newStock, product_id]
            );

            // Create transaction record
            logger.info('📝 Inserting transaction record for ref: %s', reference_no);
            const [txResult] = await connection.query(
                `INSERT INTO transactions 
                 (product_id, quantity, transaction_type, user_id, notes, reference_no) 
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [product_id, quantity, transaction_type, req.user.id, notes, reference_no]
            );

            logger.info('✅ Transaction record created with ID: %s', txResult.insertId);

            // Check for low stock alert
            if (transaction_type === 'OUT') {
                const [productRows] = await connection.query(
                    'SELECT reorder_level FROM products WHERE id = ?',
                    [product_id]
                );

                if (productRows[0] && newStock <= productRows[0].reorder_level) {
                    console.log('⚠️ Low stock detected, creating alert...');
                    await connection.query(
                        `INSERT INTO low_stock_alerts (product_id, current_stock, reorder_level) 
                         VALUES (?, ?, ?)`,
                        [product_id, newStock, productRows[0].reorder_level]
                    );
                }
            }

            // Audit log
            console.log('📝 Creating audit log...');
            await connection.query(
                `INSERT INTO audit_logs (user_id, action, table_name, record_id, new_values) 
                 VALUES (?, ?, ?, ?, ?)`,
                [req.user.id, 'CREATE', 'transactions', txResult.insertId,
                JSON.stringify({
                    product_id,
                    quantity,
                    transaction_type,
                    old_stock: product.current_stock,
                    new_stock: newStock
                })]
            );

            return { txId: txResult.insertId, newStock };
        });

        logger.info('✨ Transaction process finished. Result: %o', resultData);

        if (req.io) {
            console.log('✅ Emitting transaction_created event via Socket.io');
            req.io.emit('transaction_created', {
                id: resultData.txId,
                type: transaction_type,
                quantity: quantity,
                product_id: product_id,
                user: req.user.username,
                timestamp: new Date()
            });
            req.io.emit('product_updated', { id: product_id, trigger: 'transaction' });
            req.io.emit('low_stock_check');
        } else {
            console.error('❌ req.io is undefined in transactions route');
        }



        res.status(201).json({
            success: true,
            message: 'Transaction recorded successfully',
            transactionId: resultData.txId,
            newStock: resultData.newStock
        });
    } catch (error) {
        logger.error('Transaction creation FATAL error: %s', error.message, { stack: error.stack });
        res.status(400).json({
            success: false,
            message: error.message || 'Server error recording transaction'
        });
    }
});

// Get transaction statistics
router.get('/stats', auth, async (req, res) => {
    try {
        const today = new Date().toISOString().split('T')[0];

        const [todayStats, monthlyStats] = await Promise.all([
            query(`
        SELECT 
          transaction_type,
          COUNT(*) as count,
          SUM(quantity) as total_quantity
        FROM transactions 
        WHERE DATE(transaction_date) = ?
        GROUP BY transaction_type
      `, [today]),

            query(`
        SELECT 
          DATE_FORMAT(transaction_date, '%Y-%m') as month,
          transaction_type,
          COUNT(*) as count,
          SUM(quantity) as total_quantity
        FROM transactions 
        WHERE transaction_date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
        GROUP BY month, transaction_type
        ORDER BY month DESC
      `)
        ]);

        res.json({
            success: true,
            todayStats,
            monthlyStats
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching transaction stats'
        });
    }
});

// Get single transaction
router.get('/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;
        const transactions = await query(
            `SELECT t.*, p.name as product_name, p.sku as product_sku, u.username as user_name, u.full_name as user_full_name
             FROM transactions t
             LEFT JOIN products p ON t.product_id = p.id
             LEFT JOIN users u ON t.user_id = u.id
             WHERE t.id = ?`,
            [id]
        );

        if (transactions.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found'
            });
        }

        res.json({
            success: true,
            transaction: transactions[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching transaction'
        });
    }
});

// Delete transaction (with stock reversal)
router.delete('/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;

        await withTransaction(async (connection) => {
            // Get transaction details
            const [transactions] = await connection.query(
                'SELECT * FROM transactions WHERE id = ? FOR UPDATE',
                [id]
            );

            if (transactions.length === 0) {
                throw new Error('Transaction not found');
            }

            const transaction = transactions[0];
            const { product_id, quantity, transaction_type } = transaction;

            // Reverse stock change
            const [products] = await connection.query(
                'SELECT current_stock FROM products WHERE id = ? FOR UPDATE',
                [product_id]
            );

            if (products.length > 0) {
                const currentStock = products[0].current_stock;
                let newStock;

                if (transaction_type === 'IN') {
                    // Was stock-in, so subtract it back
                    newStock = currentStock - quantity;
                } else {
                    // Was stock-out, so add it back
                    newStock = currentStock + quantity;
                }

                if (newStock < 0) {
                    throw new Error('Cannot delete transaction: Reversing this would result in negative stock');
                }

                await connection.query(
                    'UPDATE products SET current_stock = ? WHERE id = ?',
                    [newStock, product_id]
                );
            }

            // Delete transaction
            await connection.query('DELETE FROM transactions WHERE id = ?', [id]);
        });

        res.json({
            success: true,
            message: 'Transaction deleted and stock reversed'
        });
    } catch (error) {
        console.error(error);
        res.status(400).json({
            success: false,
            message: error.message || 'Server error deleting transaction'
        });
    }
});

// Update transaction (simple version: notes and reference_no)
router.put('/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;
        const { notes, reference_no } = req.body;

        const result = await query(
            'UPDATE transactions SET notes = ?, reference_no = ? WHERE id = ?',
            [notes, reference_no, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Transaction not found'
            });
        }

        res.json({
            success: true,
            message: 'Transaction updated successfully'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error updating transaction'
        });
    }
});

module.exports = router;