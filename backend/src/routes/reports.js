const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { query } = require('../config/database');
const ExcelJS = require('exceljs');

// Stock report
router.get('/stock', auth, async (req, res) => {
    try {
        const { category_id, stock_status, format } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (category_id) {
            whereClause += ' AND p.category_id = ?';
            params.push(category_id);
        }

        if (stock_status === 'low') {
            whereClause += ' AND p.current_stock <= p.reorder_level AND p.current_stock > 0';
        } else if (stock_status === 'out') {
            whereClause += ' AND p.current_stock = 0';
        } else if (stock_status === 'normal') {
            whereClause += ' AND p.current_stock > p.reorder_level';
        }

        const products = await query(`
      SELECT 
        p.id,
        p.sku,
        p.name,
        p.description,
        c.name as category,
        p.unit_price,
        p.current_stock,
        p.reorder_level,
        (p.current_stock * p.unit_price) as stock_value,
        CASE 
          WHEN p.current_stock = 0 THEN 'Out of Stock'
          WHEN p.current_stock <= p.reorder_level THEN 'Low Stock'
          ELSE 'Normal'
        END as status
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ${whereClause}
      ORDER BY p.current_stock ASC
    `, params);

        if (format === 'excel') {
            // Generate Excel report
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Stock Report');

            // Add headers
            worksheet.columns = [
                { header: 'SKU', key: 'sku', width: 15 },
                { header: 'Product Name', key: 'name', width: 30 },
                { header: 'Category', key: 'category', width: 20 },
                { header: 'Unit Price', key: 'unit_price', width: 15 },
                { header: 'Current Stock', key: 'current_stock', width: 15 },
                { header: 'Reorder Level', key: 'reorder_level', width: 15 },
                { header: 'Stock Value', key: 'stock_value', width: 15 },
                { header: 'Status', key: 'status', width: 15 }
            ];

            // Add data
            products.forEach(product => {
                worksheet.addRow({
                    sku: product.sku,
                    name: product.name,
                    category: product.category,
                    unit_price: product.unit_price,
                    current_stock: product.current_stock,
                    reorder_level: product.reorder_level,
                    stock_value: product.stock_value,
                    status: product.status
                });
            });

            // Style headers
            worksheet.getRow(1).eachCell((cell) => {
                cell.font = { bold: true };
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFE0E0E0' }
                };
                cell.border = {
                    top: { style: 'thin' },
                    left: { style: 'thin' },
                    bottom: { style: 'thin' },
                    right: { style: 'thin' }
                };
            });

            // Format currency columns
            worksheet.getColumn(4).numFmt = '#,##0.00';
            worksheet.getColumn(7).numFmt = '#,##0.00';

            // Set response headers for Excel
            res.setHeader(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            );
            res.setHeader(
                'Content-Disposition',
                'attachment; filename=stock-report.xlsx'
            );

            await workbook.xlsx.write(res);
            res.end();
        } else {
            // Return JSON
            res.json({
                success: true,
                count: products.length,
                products,
                summary: {
                    total_items: products.length,
                    total_stock_value: products.reduce((sum, p) => sum + (p.stock_value || 0), 0),
                    low_stock_count: products.filter(p => p.status === 'Low Stock').length,
                    out_of_stock_count: products.filter(p => p.status === 'Out of Stock').length
                }
            });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error generating stock report'
        });
    }
});

// Transaction report
router.get('/transactions', auth, async (req, res) => {
    try {
        const { start_date, end_date, type, format } = req.query;

        let whereClause = 'WHERE 1=1';
        const params = [];

        if (start_date) {
            whereClause += ' AND DATE(t.transaction_date) >= ?';
            params.push(start_date);
        }

        if (end_date) {
            whereClause += ' AND DATE(t.transaction_date) <= ?';
            params.push(end_date);
        }

        if (type) {
            whereClause += ' AND t.transaction_type = ?';
            params.push(type);
        }

        const transactions = await query(`
      SELECT 
        t.id,
        t.transaction_date,
        p.sku,
        p.name as product_name,
        t.transaction_type,
        t.quantity,
        p.unit_price,
        (t.quantity * p.unit_price) as total_value,
        u.username as performed_by,
        t.notes,
        t.reference_no
      FROM transactions t
      LEFT JOIN products p ON t.product_id = p.id
      LEFT JOIN users u ON t.user_id = u.id
      ${whereClause}
      ORDER BY t.transaction_date DESC
    `, params);

        if (format === 'excel') {
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Transaction Report');

            worksheet.columns = [
                { header: 'Date', key: 'transaction_date', width: 20 },
                { header: 'Transaction ID', key: 'id', width: 15 },
                { header: 'SKU', key: 'sku', width: 15 },
                { header: 'Product Name', key: 'product_name', width: 30 },
                { header: 'Type', key: 'transaction_type', width: 10 },
                { header: 'Quantity', key: 'quantity', width: 12 },
                { header: 'Unit Price', key: 'unit_price', width: 12 },
                { header: 'Total Value', key: 'total_value', width: 15 },
                { header: 'Performed By', key: 'performed_by', width: 15 },
                { header: 'Reference', key: 'reference_no', width: 20 },
                { header: 'Notes', key: 'notes', width: 30 }
            ];

            transactions.forEach(transaction => {
                worksheet.addRow({
                    ...transaction,
                    transaction_date: new Date(transaction.transaction_date).toLocaleString()
                });
            });

            // Style headers
            worksheet.getRow(1).eachCell((cell) => {
                cell.font = { bold: true };
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFE0E0E0' }
                };
                cell.border = {
                    top: { style: 'thin' },
                    left: { style: 'thin' },
                    bottom: { style: 'thin' },
                    right: { style: 'thin' }
                };
            });

            // Format columns
            worksheet.getColumn(7).numFmt = '#,##0.00';
            worksheet.getColumn(8).numFmt = '#,##0.00';

            res.setHeader(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            );
            res.setHeader(
                'Content-Disposition',
                'attachment; filename=transaction-report.xlsx'
            );

            await workbook.xlsx.write(res);
            res.end();
        } else {
            res.json({
                success: true,
                count: transactions.length,
                transactions,
                summary: {
                    total_transactions: transactions.length,
                    total_quantity_in: transactions
                        .filter(t => t.transaction_type === 'IN')
                        .reduce((sum, t) => sum + t.quantity, 0),
                    total_quantity_out: transactions
                        .filter(t => t.transaction_type === 'OUT')
                        .reduce((sum, t) => sum + t.quantity, 0),
                    total_value: transactions.reduce((sum, t) => sum + t.total_value, 0)
                }
            });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error generating transaction report'
        });
    }
});

// Sales report
router.get('/sales', auth, async (req, res) => {
    try {
        const { start_date, end_date, group_by = 'daily' } = req.query;

        let dateFormat, groupByField;

        switch (group_by) {
            case 'daily':
                dateFormat = '%Y-%m-%d';
                groupByField = 'DATE(t.transaction_date)';
                break;
            case 'weekly':
                dateFormat = '%Y-%u';
                groupByField = 'YEARWEEK(t.transaction_date)';
                break;
            case 'monthly':
                dateFormat = '%Y-%m';
                groupByField = 'DATE_FORMAT(t.transaction_date, "%Y-%m")';
                break;
            default:
                dateFormat = '%Y-%m-%d';
                groupByField = 'DATE(t.transaction_date)';
        }

        const sales = await query(`
      SELECT 
        ${groupByField} as period,
        DATE_FORMAT(MIN(t.transaction_date), ?) as period_label,
        COUNT(*) as total_transactions,
        SUM(t.quantity) as total_quantity,
        SUM(t.quantity * p.unit_price) as total_sales,
        AVG(p.unit_price) as avg_price
      FROM transactions t
      LEFT JOIN products p ON t.product_id = p.id
      WHERE t.transaction_type = 'OUT'
        ${start_date ? 'AND DATE(t.transaction_date) >= ?' : ''}
        ${end_date ? 'AND DATE(t.transaction_date) <= ?' : ''}
      GROUP BY ${groupByField}
      ORDER BY period DESC
    `, [dateFormat, ...(start_date ? [start_date] : []), ...(end_date ? [end_date] : [])]);

        const topProducts = await query(`
      SELECT 
        p.id,
        p.sku,
        p.name,
        SUM(t.quantity) as total_sold,
        SUM(t.quantity * p.unit_price) as total_revenue
      FROM transactions t
      LEFT JOIN products p ON t.product_id = p.id
      WHERE t.transaction_type = 'OUT'
        ${start_date ? 'AND DATE(t.transaction_date) >= ?' : ''}
        ${end_date ? 'AND DATE(t.transaction_date) <= ?' : ''}
      GROUP BY p.id
      ORDER BY total_sold DESC
      LIMIT 10
    `, [...(start_date ? [start_date] : []), ...(end_date ? [end_date] : [])]);

        res.json({
            success: true,
            sales,
            top_products: topProducts,
            summary: {
                total_sales: sales.reduce((sum, s) => sum + (s.total_sales || 0), 0),
                total_quantity_sold: sales.reduce((sum, s) => sum + (s.total_quantity || 0), 0),
                average_daily_sales: sales.length > 0
                    ? sales.reduce((sum, s) => sum + (s.total_sales || 0), 0) / sales.length
                    : 0
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: 'Server error generating sales report'
        });
    }
});

module.exports = router;