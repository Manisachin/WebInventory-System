-- Create database
CREATE DATABASE IF NOT EXISTS inventory_db;
USE inventory_db;

-- Users table
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('admin', 'staff') DEFAULT 'staff',
    full_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_role (role)
);

-- Categories table
CREATE TABLE categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (name)
);

-- Products table
CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    category_id INT,
    unit_price DECIMAL(10,2) NOT NULL,
    current_stock INT DEFAULT 0,
    reorder_level INT DEFAULT 10,
    supplier VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_sku (sku),
    INDEX idx_name (name),
    INDEX idx_category (category_id),
    INDEX idx_stock (current_stock),
    INDEX idx_reorder (reorder_level)
);

-- Transactions table
CREATE TABLE transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    transaction_type ENUM('IN', 'OUT') NOT NULL,
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_id INT NOT NULL,
    notes TEXT,
    reference_no VARCHAR(100),
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_product (product_id),
    INDEX idx_type (transaction_type),
    INDEX idx_date (transaction_date),
    INDEX idx_user (user_id)
);

-- Audit logs table
CREATE TABLE audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(50),
    record_id INT,
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX idx_action (action),
    INDEX idx_table (table_name),
    INDEX idx_user (user_id),
    INDEX idx_created (created_at)
);

-- Low stock alerts table
CREATE TABLE low_stock_alerts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    current_stock INT,
    reorder_level INT,
    alert_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP NULL,
    resolved_by INT NULL,
    notes TEXT,
    FOREIGN KEY (product_id) REFERENCES products(id),
    FOREIGN KEY (resolved_by) REFERENCES users(id),
    INDEX idx_product (product_id),
    INDEX idx_resolved (is_resolved),
    INDEX idx_date (alert_date)
);

-- Insert default admin user (password: Admin@123)
INSERT INTO users (username, email, password_hash, role, full_name) 
VALUES ('admin', 'admin@inventory.com', 
        '$2b$10$cT0nwul5LArR4jxlNwwpKOz1xHBkBWSBDAc9h7b51iKCWWo/Xh3QO', 
        'admin', 'System Administrator');

-- Insert default staff user (password: Staff@123)
INSERT INTO users (username, email, password_hash, role, full_name) 
VALUES ('staff', 'staff@inventory.com', 
        '$2b$10$7E/Q4tfS3peiaMW45VKFHO/R.lGpWVKn/9NXBxvpw8rUuttFJX8ni', 
        'staff', 'Staff User');

-- Insert sample categories
INSERT INTO categories (name, description) VALUES
('Electronics', 'Electronic devices and components'),
('Stationery', 'Office stationery items'),
('Furniture', 'Office furniture and equipment'),
('Clothing', 'Apparel and fashion items'),
('Food & Beverages', 'Food products and beverages'),
('Books', 'Books and publications'),
('Toys', 'Children toys and games'),
('Sports', 'Sports equipment'),
('Beauty', 'Beauty and personal care'),
('Automotive', 'Automotive parts and accessories');

-- Insert sample products
INSERT INTO products (sku, name, description, category_id, unit_price, current_stock, reorder_level, supplier) VALUES
('ELEC-001', 'Laptop Pro', 'High-performance laptop with 16GB RAM', 1, 89999.99, 25, 5, 'Tech Supplier Inc.'),
('ELEC-002', 'Wireless Mouse', 'Ergonomic wireless mouse', 1, 2499.99, 150, 20, 'Tech Supplier Inc.'),
('STN-001', 'A4 Notebook', '100-page ruled notebook', 2, 199.99, 500, 100, 'Stationery World'),
('STN-002', 'Blue Pen', 'Smooth writing blue ink pen', 2, 29.99, 1000, 200, 'Stationery World'),
('FURN-001', 'Office Chair', 'Ergonomic office chair with lumbar support', 3, 7999.99, 30, 10, 'Furniture Depot'),
('FURN-002', 'Desk Lamp', 'LED desk lamp with adjustable brightness', 3, 1499.99, 75, 15, 'Furniture Depot'),
('CLOTH-001', 'T-Shirt', 'Cotton crew neck t-shirt', 4, 999.99, 200, 50, 'Fashion Hub'),
('CLOTH-002', 'Jeans', 'Denim jeans with stretch fabric', 4, 1999.99, 150, 30, 'Fashion Hub'),
('FOOD-001', 'Coffee Beans', 'Premium arabica coffee beans 500g', 5, 899.99, 100, 20, 'Food Distributors'),
('FOOD-002', 'Green Tea', 'Organic green tea leaves 250g', 5, 499.99, 200, 40, 'Food Distributors');

-- Insert sample transactions
INSERT INTO transactions (product_id, quantity, transaction_type, user_id, notes) VALUES
(1, 10, 'IN', 1, 'Initial stock'),
(2, 50, 'IN', 1, 'Initial stock'),
(1, 5, 'OUT', 2, 'Sales to customer'),
(2, 10, 'OUT', 2, 'Sales to customer'),
(3, 100, 'IN', 1, 'New shipment'),
(4, 200, 'IN', 1, 'New shipment'),
(3, 50, 'OUT', 2, 'Office supply'),
(4, 100, 'OUT', 2, 'Office supply');

-- Insert sample audit logs
INSERT INTO audit_logs (user_id, action, table_name, record_id, ip_address) VALUES
(1, 'LOGIN', 'users', 1, '127.0.0.1'),
(2, 'LOGIN', 'users', 2, '127.0.0.1'),
(1, 'CREATE', 'products', 1, '127.0.0.1'),
(1, 'CREATE', 'products', 2, '127.0.0.1');