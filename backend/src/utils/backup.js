const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const cron = require('node-cron');
const logger = require('./logger');
require('dotenv').config();

const BACKUP_PATH = process.env.BACKUP_PATH || './backups';
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'inventory_db';

// Create backup directory if it doesn't exist
if (!fs.existsSync(BACKUP_PATH)) {
    fs.mkdirSync(BACKUP_PATH, { recursive: true });
}

const createBackup = () => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(BACKUP_PATH, `backup-${timestamp}.sql`);

    const command = `mysqldump -h ${DB_HOST} -u ${DB_USER} -p${DB_PASSWORD} ${DB_NAME} > ${backupFile}`;

    exec(command, (error, stdout, stderr) => {
        if (error) {
            logger.error('Backup failed:', error);
            console.error('Backup failed:', error);
            return;
        }

        logger.info(`Backup created: ${backupFile}`);
        console.log(`✅ Backup created: ${backupFile}`);

        // Cleanup old backups (keep last 7 days)
        cleanupOldBackups();
    });
};

const cleanupOldBackups = () => {
    const files = fs.readdirSync(BACKUP_PATH);
    const now = new Date().getTime();
    const sevenDaysAgo = now - (7 * 24 * 60 * 60 * 1000);

    files.forEach(file => {
        if (file.endsWith('.sql')) {
            const filePath = path.join(BACKUP_PATH, file);
            const stats = fs.statSync(filePath);

            if (stats.mtime.getTime() < sevenDaysAgo) {
                fs.unlinkSync(filePath);
                logger.info(`Old backup deleted: ${file}`);
                console.log(`🗑️ Old backup deleted: ${file}`);
            }
        }
    });
};

// Schedule automatic backups
if (process.env.BACKUP_CRON_SCHEDULE) {
    cron.schedule(process.env.BACKUP_CRON_SCHEDULE, () => {
        logger.info('Starting scheduled backup...');
        createBackup();
    });

    console.log(`📅 Backup scheduler initialized: ${process.env.BACKUP_CRON_SCHEDULE}`);
}

// Manual backup function
const manualBackup = () => {
    logger.info('Starting manual backup...');
    createBackup();
};

module.exports = {
    createBackup,
    manualBackup,
    cleanupOldBackups
};