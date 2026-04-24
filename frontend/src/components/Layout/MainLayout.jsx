import React, { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import {
    Container,
    Navbar,
    Nav,
    NavDropdown,
    Offcanvas,
    Button,
    Badge
} from 'react-bootstrap';
import {
    FaHome,
    FaBox,
    FaExchangeAlt,
    FaChartBar,
    FaUsers,
    FaCog,
    FaBars,
    FaSignOutAlt,
    FaUserCircle,
    FaBell,
    FaDatabase
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';

const MainLayout = () => {
    const { user, logout } = useAuth();
    const [showSidebar, setShowSidebar] = useState(false);

    const menuItems = [
        { path: '/dashboard', icon: <FaHome />, label: 'Dashboard', exact: true },
        { path: '/products', icon: <FaBox />, label: 'Products' },
        { path: '/categories', icon: <FaDatabase />, label: 'Categories' },
        { path: '/transactions', icon: <FaExchangeAlt />, label: 'Transactions' },
        { path: '/reports', icon: <FaChartBar />, label: 'Reports' },
        ...(user?.role === 'admin' || user?.role === 'staff' ? [
            { path: '/users', icon: <FaUsers />, label: 'Users' },
            { path: '/audit-logs', icon: <FaDatabase />, label: 'Audit Logs' }
        ] : []),
        { path: '/settings', icon: <FaCog />, label: 'Settings' }
    ];

    const handleLogout = () => {
        if (window.confirm('Are you sure you want to logout?')) {
            logout();
        }
    };

    return (
        <div className="layout-wrapper">
            {/* Top Navigation */}
            <Navbar bg="dark" variant="dark" expand="lg" className="navbar-sticky">
                <Container fluid>
                    <Button
                        variant="dark"
                        className="sidebar-toggle d-lg-none"
                        onClick={() => setShowSidebar(!showSidebar)}
                    >
                        <FaBars />
                    </Button>

                    <Navbar.Brand href="/" className="d-flex align-items-center">
                        <div className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-2"
                            style={{ width: '30px', height: '30px' }}>
                            IMS
                        </div>
                        <span className="fw-bold">Inventory System</span>
                    </Navbar.Brand>

                    <Navbar.Toggle aria-controls="navbar-nav" />

                    <Navbar.Collapse id="navbar-nav">
                        <Nav className="ms-auto align-items-center">
                            <Nav.Item className="me-3">
                                <Button variant="outline-light" size="sm">
                                    <FaBell />
                                    <Badge bg="danger" pill className="ms-1">3</Badge>
                                </Button>
                            </Nav.Item>

                            <NavDropdown
                                title={
                                    <div className="d-inline-flex align-items-center">
                                        <FaUserCircle className="me-2" size={20} />
                                        <span>{user?.full_name || user?.username}</span>
                                        <Badge bg={user?.role === 'admin' ? 'danger' : 'info'} className="ms-2">
                                            {user?.role}
                                        </Badge>
                                    </div>
                                }
                                align="end"
                            >
                                <NavDropdown.Item href="/profile">
                                    <FaUserCircle className="me-2" />
                                    My Profile
                                </NavDropdown.Item>
                                <NavDropdown.Divider />
                                <NavDropdown.Item onClick={handleLogout} className="text-danger">
                                    <FaSignOutAlt className="me-2" />
                                    Logout
                                </NavDropdown.Item>
                            </NavDropdown>
                        </Nav>
                    </Navbar.Collapse>
                </Container>
            </Navbar>

            <Container fluid className="main-container p-0">
                <div className="d-flex">
                    {/* Sidebar for desktop */}
                    <div className="sidebar d-none d-lg-block">
                        <div className="sidebar-sticky">
                            <div className="sidebar-header">
                                <h5>Main Menu</h5>
                            </div>
                            <Nav className="flex-column">
                                {menuItems.map((item, index) => {
                                    const isActive = window.location.pathname === item.path;
                                    return (
                                        <Nav.Link
                                            key={index}
                                            as={Link}
                                            to={item.path}
                                            className={`sidebar-link ${isActive ? 'active' : ''}`}
                                        >
                                            {item.icon}
                                            <span className="ms-2">{item.label}</span>
                                        </Nav.Link>
                                    );
                                })}
                            </Nav>
                        </div>
                    </div>

                    {/* Main content */}
                    <main className="main-content flex-grow-1">
                        <Outlet />
                    </main>
                </div>
            </Container>

            {/* Mobile Sidebar */}
            <Offcanvas
                show={showSidebar}
                onHide={() => setShowSidebar(false)}
                className="d-lg-none"
                placement="start"
            >
                <Offcanvas.Header closeButton>
                    <Offcanvas.Title>Menu</Offcanvas.Title>
                </Offcanvas.Header>
                <Offcanvas.Body>
                    <Nav className="flex-column">
                        {menuItems.map((item, index) => {
                            const isActive = window.location.pathname === item.path;
                            return (
                                <Nav.Link
                                    key={index}
                                    as={Link}
                                    to={item.path}
                                    className={`sidebar-link ${isActive ? 'active' : ''}`}
                                    onClick={() => setShowSidebar(false)}
                                >
                                    {item.icon}
                                    <span className="ms-2">{item.label}</span>
                                </Nav.Link>
                            );
                        })}
                    </Nav>
                </Offcanvas.Body>
            </Offcanvas>

            {/* Footer */}
            <footer className="footer mt-auto py-3 bg-light border-top">
                <Container fluid>
                    <div className="d-flex justify-content-between align-items-center">
                        <div>
                            <span className="text-muted">
                                © {new Date().getFullYear()} Inventory Management System v1.0
                            </span>
                        </div>
                        <div>
                            <span className="text-muted">
                                {user?.role === 'admin' ? 'Administrator' : 'Staff'} Mode
                            </span>
                        </div>
                    </div>
                </Container>
            </footer>
        </div>
    );
};

export default MainLayout;