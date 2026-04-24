const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setup() {
    console.log('--- Database Setup Script ---');
    console.log('Connecting to MySQL with:');
    console.log(`- Host: ${process.env.DB_HOST}`);
    console.log(`- User: ${process.env.DB_USER}`);
    console.log(`- Database: ${process.env.DB_NAME}`);

    let connection;
    try {
        // First connect without database to create it if it doesn't exist
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
        });

        console.log('✅ Connected to MySQL server.');

        // Create database
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``);
        console.log(`✅ Database "${process.env.DB_NAME}" ensured.`);

        await connection.query(`USE \`${process.env.DB_NAME}\``);

        // Read and run schema.sql
        const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
        if (fs.existsSync(schemaPath)) {
            const schema = fs.readFileSync(schemaPath, 'utf8');
            // Split by semicolon but ignore semicolons inside strings or comments
            // For simplicity in this script, we'll split by semicolon and filter out empty strings
            const statements = schema.split(';').filter(s => s.trim().length > 0);

            console.log(`Found ${statements.length} SQL statements. Executing...`);

            for (const statement of statements) {
                try {
                    await connection.query(statement);
                } catch (err) {
                    // Ignore errors for existing tables or data if they are duplicates
                    if (!err.message.includes('already exists') && !err.message.includes('Duplicate entry')) {
                        console.error(`⚠️  Warning in statement: ${statement.substring(0, 50)}...`);
                        console.error(`   Error: ${err.message}`);
                    }
                }
            }
            console.log('✅ Schema initialized successfully.');
        } else {
            console.error('❌ database/schema.sql not found!');
        }

        console.log('\n--- SETUP COMPLETE ---');
        console.log('Default Admin Login:');
        console.log('Username: admin');
        console.log('Password: Admin@123');
        console.log('\nYou can now run: npm start');

    } catch (error) {
        console.error('\n❌ SETUP FAILED');
        if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.error('Reason: Access denied! Your DB_PASSWORD in .env is incorrect.');
        } else {
            console.error(`Reason: ${error.message}`);
        }
        console.log('\nPlease fix your .env file and run this script again.');
    } finally {
        if (connection) await connection.end();
    }
}

setup();
