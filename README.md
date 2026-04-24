# 📦 Inventory Management System (WebInventory)

A comprehensive, real-time Web-based Inventory Management System designed to streamline stock tracking, transaction management, and warehouse operations. Built with a modern tech stack ensuring high performance, security, and scalability.

---

## 🚀 Key Features

- **🔐 Robust Authentication**: Secure login for Admin and Staff with JWT-based sessions and role-based access control.
- **📦 Product Management**: Full CRUD operations for products with SKU tracking, category management, and supplier details.
- **🔄 Real-time Transactions**: Instant updates for stock "IN" and "OUT" movements using Socket.io for immediate visibility.
- **⚠️ Low Stock Alerts**: Automatic system alerts when stock levels fall below predefined thresholds.
- **📑 Audit Logging**: Detailed logs of all system activities for accountability and security.
- **📊 Reporting**: Advanced reporting features with the ability to export data to Excel format.
- **🛡️ Security**: Implemented industry standards like password hashing (bcrypt), rate limiting, and security headers (helmet).

---

## 🛠️ Technology Stack

### Backend
- **Node.js & Express**: Core server framework.
- **MySQL**: Relational database for structured data storage.
- **Socket.io**: Enabling real-time bi-directional communication.
- **Winston**: Advanced logging system.
- **ExcelJS**: Generating professional spreadsheet reports.

### Frontend
- **React.js**: Modern component-based UI.
- **Tailwind CSS**: Utility-first styling for a sleek, responsive design.
- **Axios**: Promised-based HTTP client for API requests.

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v16 or higher)
- [MySQL Server](https://www.mysql.com/downloads/)
- [Git](https://git-scm.com/)

---

## ⚙️ Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/WebInventory.git
cd WebInventory
```

### 2. Database Setup
1. Create a database named `inventory_db` in your MySQL server.
2. Import the schema and sample data:
```bash
mysql -u root -p inventory_db < database/schema.sql
```

### 3. Backend Configuration
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file based on `.env.example` and configure your database credentials:
   ```bash
   cp .env.example .env
   ```
4. Start the backend server:
   ```bash
   npm run dev
   ```

### 4. Frontend Configuration
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file based on `.env.example`:
   ```bash
   cp .env.example .env
   ```
4. Start the frontend application:
   ```bash
   npm start
   ```

---

## 🔑 Default Credentials

| Role  | Username | Password |
|-------|----------|----------|
| Admin | admin    | Admin@123 |
| Staff | staff    | Staff@123 |

---

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

Developed with ❤️ by [Your Name]
