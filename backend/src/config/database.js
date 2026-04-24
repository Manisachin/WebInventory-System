const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'inventory_db',
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
});

// Test connection
pool.getConnection()
    .then(connection => {
        console.log('✅ Database connected successfully');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Database connection failed:', err.message);
        console.error('Please ensure MySQL is running and credentials in .env are correct.');
        process.exit(1);
    });

// Query helper function (uses pool.query instead of pool.execute to avoid protocol issues)
const query = async (sql, params) => {
    try {
        const [results] = await pool.query(sql, params || []);
        return results;
    } catch (error) {
        console.error('Database query error:', error);
        throw error;
    }
};

// Transaction wrapper (Uses raw SQL commands to bypass prepared statement protocol issues)
const withTransaction = async (callback) => {
    const connection = await pool.getConnection();
    try {
        console.log('🔄 Starting Transaction...');
        await connection.query('START TRANSACTION');
        const result = await callback(connection);
        await connection.query('COMMIT');
        console.log('✅ Transaction Committed Successfully');
        return result;
    } catch (error) {
        console.error('❌ Transaction Error, Rolling Back...', error.message);
        try {
            await connection.query('ROLLBACK');
        } catch (rollbackError) {
            console.error('⚠️ Rollback Failed:', rollbackError.message);
        }
        throw error;
    } finally {
        connection.release();
    }
};

module.exports = { pool, query, withTransaction };