const { query, withTransaction } = require('../config/database');
const logger = require('../utils/logger');
const ExcelJS = require('exceljs');
const moment = require('moment');

// Get all products with pagination
exports.getProducts = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const search = req.query.search || '';
        const category = req.query.category || '';
        const sortBy = req.query.sortBy || 'id';
        const sortOrder = req.query.sortOrder || 'DESC';

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (search) {
            whereClause += ' AND (p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ?)';
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm);
        }

        if (category) {
            whereClause += ' AND p.category_id = ?';
            params.push(category);
        }

        const stockStatus = req.query.stockStatus || '';
        if (stockStatus === 'low') {
            whereClause += ' AND p.current_stock <= p.reorder_level AND p.current_stock > 0';
        } else if (stockStatus === 'out') {
            whereClause += ' AND p.current_stock = 0';
        } else if (stockStatus === 'normal') {
            whereClause += ' AND p.current_stock > p.reorder_level';
        }

        // Validate sort column to prevent SQL injection
        const allowedSortColumns = ['id', 'sku', 'name', 'unit_price', 'current_stock', 'created_at', 'category_name'];
        const sortColumn = allowedSortColumns.includes(sortBy)
            ? (sortBy === 'category_name' ? 'c.name' : `p.${sortBy}`)
            : 'p.id';
        const order = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

        // Get total count
        const countQuery = `SELECT COUNT(*) as total FROM products p ${whereClause}`;
        const countResult = await query(countQuery, params);
        const total = countResult[0].total;
        const totalPages = Math.ceil(total / limit);

        // Get products
        const productsQuery = `
      SELECT p.*, c.name as category_name, 
             CASE 
               WHEN p.current_stock <= p.reorder_level AND p.current_stock > 0 THEN 'LOW'
               WHEN p.current_stock = 0 THEN 'OUT'
               ELSE 'NORMAL'
             END as stock_status
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereClause}
      ORDER BY ${sortColumn} ${order}
      LIMIT ? OFFSET ?
    `;
        params.push(limit, offset);
        const products = await query(productsQuery, params);

        res.json({
            success: true,
            products,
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
        logger.error('Get products error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching products'
        });
    }
};

// Get single product
exports.getProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const products = await query(
            `SELECT p.*, c.name as category_name 
       FROM products p 
       LEFT JOIN categories c ON p.category_id = c.id 
       WHERE p.id = ?`,
            [id]
        );

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        res.json({
            success: true,
            product: products[0]
        });
    } catch (error) {
        logger.error('Get product error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching product'
        });
    }
};

// Create product
exports.createProduct = async (req, res) => {
    try {
        const {
            sku, name, description, category_id,
            unit_price, reorder_level, supplier
        } = req.body;

        // Check if SKU exists
        const existing = await query(
            'SELECT id FROM products WHERE sku = ?',
            [sku]
        );

        if (existing.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'SKU already exists'
            });
        }

        const result = await query(
            `INSERT INTO products 
       (sku, name, description, category_id, unit_price, reorder_level, supplier) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [sku, name, description, category_id, unit_price, reorder_level || 10, supplier]
        );

        // Create audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, new_values) 
       VALUES (?, ?, ?, ?, ?)`,
            [req.user.id, 'CREATE', 'products', result.insertId,
            JSON.stringify({ sku, name, unit_price })]
        );

        logger.info(`Product created: ${name}`, {
            productId: result.insertId,
            userId: req.user.id
        });

        // Emit socket event
        if (req.io) {
            req.io.emit('product_updated', {
                action: 'create',
                productId: result.insertId,
                name: name
            });
        }


        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            productId: result.insertId
        });
    } catch (error) {
        logger.error('Create product error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error creating product'
        });
    }
};

// Update product
exports.updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        // Get old values
        const oldProduct = await query(
            'SELECT * FROM products WHERE id = ?',
            [id]
        );

        if (oldProduct.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Build update query dynamically
        const updateFields = [];
        const values = [];

        Object.keys(updates).forEach(key => {
            if (updates[key] !== undefined && key !== 'id') {
                updateFields.push(`${key} = ?`);
                values.push(updates[key]);
            }
        });

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No updates provided'
            });
        }

        values.push(id);
        const queryStr = `UPDATE products SET ${updateFields.join(', ')} WHERE id = ?`;

        await query(queryStr, values);

        // Create audit log
        await query(
            `INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values, new_values) 
       VALUES (?, ?, ?, ?, ?, ?)`,
            [req.user.id, 'UPDATE', 'products', id,
            JSON.stringify(oldProduct[0]), JSON.stringify(updates)]
        );

        logger.info(`Product updated: ${id}`, {
            productId: id,
            userId: req.user.id
        });

        res.json({
            success: true,
            message: 'Product updated successfully'
        });
    } catch (error) {
        logger.error('Update product error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error updating product'
        });
    }
};

// Delete product
exports.deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        await withTransaction(async (connection) => {
            // Get product details for audit log before deletion
            const [products] = await connection.query(
                'SELECT * FROM products WHERE id = ? FOR UPDATE',
                [id]
            );

            if (products.length === 0) {
                throw new Error('Product not found');
            }

            const product = products[0];

            // 1. Delete associated low stock alerts
            await connection.query('DELETE FROM low_stock_alerts WHERE product_id = ?', [id]);

            // 2. Delete associated transactions
            // Note: We delete transactions to allow product deletion. 
            // In some systems, you might want to prevent deletion if transactions exist,
            // but for this project we'll follow the user's request to "make products delete".
            await connection.query('DELETE FROM transactions WHERE product_id = ?', [id]);

            // 3. Delete the product
            await connection.query('DELETE FROM products WHERE id = ?', [id]);

            // 4. Create audit log
            await connection.query(
                `INSERT INTO audit_logs (user_id, action, table_name, record_id, old_values) 
                 VALUES (?, ?, ?, ?, ?)`,
                [req.user.id, 'DELETE', 'products', id, JSON.stringify(product)]
            );

            logger.info(`Product and related data deleted: ${id}`, {
                productId: id,
                userId: req.user.id
            });
        });

        res.json({
            success: true,
            message: 'Product and all related data deleted successfully'
        });
    } catch (error) {
        logger.error('Delete product error:', error);
        res.status(error.message === 'Product not found' ? 404 : 500).json({
            success: false,
            message: error.message || 'Server error deleting product'
        });
    }
};

// Get low stock products
exports.getLowStock = async (req, res) => {
    try {
        const products = await query(
            `SELECT p.id, p.name, p.sku, p.current_stock, p.reorder_level, 
              p.unit_price, c.name as category_name
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.current_stock <= p.reorder_level
       ORDER BY p.current_stock ASC`
        );

        // Insert alert if not already exists
        for (const product of products) {
            const existingAlert = await query(
                'SELECT id FROM low_stock_alerts WHERE product_id = ? AND is_resolved = FALSE',
                [product.id]
            );

            if (existingAlert.length === 0) {
                await query(
                    `INSERT INTO low_stock_alerts (product_id, current_stock, reorder_level) 
           VALUES (?, ?, ?)`,
                    [product.id, product.current_stock, product.reorder_level]
                );
            }
        }

        res.json({
            success: true,
            products
        });
    } catch (error) {
        logger.error('Get low stock error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching low stock products'
        });
    }
};

// Export products to Excel
exports.exportProducts = async (req, res) => {
    try {
        const products = await query(`
            SELECT p.*, c.name as category_name 
            FROM products p 
            LEFT JOIN categories c ON p.category_id = c.id 
            ORDER BY p.id DESC
        `);

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Products');

        worksheet.columns = [
            { header: 'ID', key: 'id', width: 10 },
            { header: 'SKU', key: 'sku', width: 15 },
            { header: 'Name', key: 'name', width: 30 },
            { header: 'Description', key: 'description', width: 40 },
            { header: 'Category', key: 'category_name', width: 20 },
            { header: 'Unit Price', key: 'unit_price', width: 15 },
            { header: 'Current Stock', key: 'current_stock', width: 15 },
            { header: 'Reorder Level', key: 'reorder_level', width: 15 },
            { header: 'Supplier', key: 'supplier', width: 25 },
            { header: 'Created At', key: 'created_at', width: 25 }
        ];

        products.forEach(product => {
            worksheet.addRow({
                ...product,
                created_at: moment(product.created_at).format('YYYY-MM-DD HH:mm:ss')
            });
        });

        // Styling
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE0E0E0' }
        };

        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader(
            'Content-Disposition',
            'attachment; filename=' + 'products_' + moment().format('YYYY-MM-DD') + '.xlsx'
        );

        await workbook.xlsx.write(res);
        res.end();

    } catch (error) {
        logger.error('Export products error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error exporting products'
        });
    }
};

// Import products from Excel/CSV
exports.importProducts = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No file uploaded' });
        }

        const workbook = new ExcelJS.Workbook();
        let worksheet;

        if (req.file.originalname.endsWith('.csv')) {
            await workbook.csv.readFile(req.file.path);
            worksheet = workbook.getWorksheet(1);
        } else {
            await workbook.xlsx.readFile(req.file.path);
            worksheet = workbook.getWorksheet(1);
        }

        const products = [];
        worksheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1) return; // Skip header

            const product = {
                sku: row.getCell(2).value,
                name: row.getCell(3).value,
                description: row.getCell(4).value,
                category_name: row.getCell(5).value,
                unit_price: parseFloat(row.getCell(6).value) || 0,
                current_stock: parseInt(row.getCell(7).value) || 0,
                reorder_level: parseInt(row.getCell(8).value) || 10,
                supplier: row.getCell(9).value
            };

            if (product.sku && product.name) {
                products.push(product);
            }
        });

        if (products.length === 0) {
            return res.status(400).json({ success: false, message: 'No valid products found in file' });
        }

        // Get all categories to map names to IDs
        const categories = await query('SELECT id, name FROM categories');
        const categoryMap = {};
        categories.forEach(c => {
            categoryMap[c.name.toLowerCase()] = c.id;
        });

        let successCount = 0;
        let skipCount = 0;

        for (const p of products) {
            // Check if SKU exists
            const existing = await query('SELECT id FROM products WHERE sku = ?', [p.sku]);

            const categoryId = p.category_name ? (categoryMap[p.category_name.toLowerCase()] || null) : null;

            if (existing.length > 0) {
                // Update existing
                await query(
                    `UPDATE products SET name = ?, description = ?, category_id = ?, 
                     unit_price = ?, current_stock = ?, reorder_level = ?, supplier = ? 
                     WHERE id = ?`,
                    [p.name, p.description, categoryId, p.unit_price, p.current_stock, p.reorder_level, p.supplier, existing[0].id]
                );
            } else {
                // Insert new
                await query(
                    `INSERT INTO products (sku, name, description, category_id, unit_price, current_stock, reorder_level, supplier) 
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [p.sku, p.name, p.description, categoryId, p.unit_price, p.current_stock, p.reorder_level, p.supplier]
                );
            }
            successCount++;
        }

        res.json({
            success: true,
            message: `Successfully processed ${successCount} products.`,
            stats: { success: successCount, skipped: skipCount }
        });

    } catch (error) {
        logger.error('Import products error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error importing products: ' + error.message
        });
    }
};