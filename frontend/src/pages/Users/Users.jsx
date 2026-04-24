import React, { useState } from 'react';
import { Container, Row, Col, Card, Table, Button, Badge, Modal, Form, Spinner } from 'react-bootstrap';
import { FaUserPlus, FaEdit, FaTrash, FaUser, FaUserShield, FaUserCheck, FaUserTimes, FaSync } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const Users = () => {
    const { user: currentUser } = useAuth();
    const queryClient = useQueryClient();

    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({
        username: '',
        email: '',
        full_name: '',
        role: 'staff',
        password: '',
        confirm_password: ''
    });
    const [selectedUser, setSelectedUser] = useState(null);

    // Fetch users
    const { data: usersData, isLoading, isError, refetch } = useQuery({
        queryKey: ['users'],
        queryFn: () => userAPI.getUsers()
    });

    const users = usersData?.users || [];

    // Create user mutation
    const createMutation = useMutation({
        mutationFn: (data) => userAPI.createUser(data),
        onSuccess: () => {
            toast.success('User created successfully');
            queryClient.invalidateQueries({ queryKey: ['users'] });
            handleCloseModal();
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to create user');
        }
    });

    // Update user mutation
    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => userAPI.updateUser(id, data),
        onSuccess: () => {
            toast.success('User updated successfully');
            queryClient.invalidateQueries({ queryKey: ['users'] });
            handleCloseModal();
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to update user');
        }
    });

    // Delete user mutation
    const deleteMutation = useMutation({
        mutationFn: (id) => userAPI.deleteUser(id),
        onSuccess: () => {
            toast.success('User deleted successfully');
            queryClient.invalidateQueries({ queryKey: ['users'] });
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to delete user');
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!formData.username || !formData.email || !formData.full_name) {
            toast.error('All fields are required');
            return;
        }

        if (!editMode && (!formData.password || formData.password.length < 6)) {
            toast.error('Password must be at least 6 characters');
            return;
        }

        if (!editMode && formData.password !== formData.confirm_password) {
            toast.error('Passwords do not match');
            return;
        }

        if (editMode && selectedUser) {
            // Update user
            const updateData = {
                email: formData.email,
                full_name: formData.full_name,
                role: formData.role
            };

            // Only add password if provided
            if (formData.password) {
                if (formData.password.length < 6) {
                    toast.error('New password must be at least 6 characters');
                    return;
                }
                updateData.password = formData.password;
            }

            updateMutation.mutate({
                id: selectedUser.id,
                data: updateData
            });
        } else {
            // Add new user
            createMutation.mutate({
                username: formData.username,
                email: formData.email,
                full_name: formData.full_name,
                role: formData.role,
                password: formData.password
            });
        }
    };

    const handleEdit = (user) => {
        setSelectedUser(user);
        setFormData({
            username: user.username,
            email: user.email,
            full_name: user.full_name,
            role: user.role,
            password: '',
            confirm_password: ''
        });
        setEditMode(true);
        setShowModal(true);
    };

    const handleDelete = (id) => {
        if (id === currentUser?.id) {
            toast.error('You cannot delete your own account');
            return;
        }

        if (window.confirm('Are you sure you want to delete this user?')) {
            deleteMutation.mutate(id);
        }
    };

    const toggleUserStatus = (userToToggle) => {
        if (userToToggle.id === currentUser?.id) {
            toast.error('You cannot deactivate your own account');
            return;
        }

        updateMutation.mutate({
            id: userToToggle.id,
            data: { is_active: !userToToggle.is_active }
        });
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditMode(false);
        setSelectedUser(null);
        setFormData({
            username: '',
            email: '',
            full_name: '',
            role: 'staff',
            password: '',
            confirm_password: ''
        });
    };

    const handleShowModal = () => {
        setShowModal(true);
    };

    const renderRoleBadge = (role) => {
        return role === 'admin'
            ? <Badge bg="danger">Admin</Badge>
            : <Badge bg="info">Staff</Badge>;
    };

    const renderStatusBadge = (is_active) => {
        return is_active
            ? <Badge bg="success">Active</Badge>
            : <Badge bg="secondary">Inactive</Badge>;
    };

    const renderUserIcon = (role) => {
        return role === 'admin' ? <FaUserShield /> : <FaUser />;
    };

    if (isLoading) {
        return (
            <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <Spinner animation="border" variant="primary" />
            </Container>
        );
    }

    return (
        <Container fluid className="py-4">
            <Row className="mb-4 align-items-center">
                <Col>
                    <h1 className="h2 mb-0">
                        <FaUser className="me-2 text-primary" />
                        User Management
                    </h1>
                    <p className="text-muted mb-0">Manage system users and permissions</p>
                </Col>
                <Col xs="auto">
                    <div className="d-flex gap-2">
                        <Button variant="outline-secondary" onClick={() => refetch()}>
                            <FaSync />
                        </Button>
                        <Button variant="primary" onClick={handleShowModal}>
                            <FaUserPlus className="me-2" />
                            Add User
                        </Button>
                    </div>
                </Col>
            </Row>

            {isError && (
                <div className="alert alert-danger mb-4">
                    Error loading users. Please try again.
                </div>
            )}

            <Card className="shadow-sm border-0">
                <Card.Body className="p-0">
                    <Table hover responsive className="mb-0">
                        <thead className="bg-light">
                            <tr>
                                <th className="ps-4">User</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th className="text-end pe-4">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.length > 0 ? (
                                users.map((userItem) => (
                                    <tr key={userItem.id} className="align-middle">
                                        <td className="ps-4">
                                            <div className="d-flex align-items-center">
                                                <div className="me-3 fs-3 text-secondary">
                                                    {renderUserIcon(userItem.role)}
                                                </div>
                                                <div>
                                                    <div className="fw-bold">{userItem.full_name}</div>
                                                    <div className="text-muted small">@{userItem.username}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td>{userItem.email}</td>
                                        <td>{renderRoleBadge(userItem.role)}</td>
                                        <td>{renderStatusBadge(userItem.is_active)}</td>
                                        <td className="text-end pe-4">
                                            <div className="d-flex justify-content-end gap-2">
                                                <Button
                                                    variant="outline-primary"
                                                    size="sm"
                                                    onClick={() => handleEdit(userItem)}
                                                >
                                                    <FaEdit />
                                                </Button>
                                                <Button
                                                    variant={userItem.is_active ? "outline-warning" : "outline-success"}
                                                    size="sm"
                                                    onClick={() => toggleUserStatus(userItem)}
                                                    disabled={userItem.id === currentUser?.id}
                                                >
                                                    {userItem.is_active ? <FaUserTimes /> : <FaUserCheck />}
                                                </Button>
                                                <Button
                                                    variant="outline-danger"
                                                    size="sm"
                                                    onClick={() => handleDelete(userItem.id)}
                                                    disabled={userItem.id === currentUser?.id}
                                                >
                                                    <FaTrash />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="5" className="text-center py-4 text-muted">No users found.</td>
                                </tr>
                            )}
                        </tbody>
                    </Table>
                </Card.Body>
            </Card>

            {/* Add/Edit Modal */}
            <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                <Modal.Header closeButton className="border-0">
                    <Modal.Title className="fw-bold">
                        {editMode ? 'Edit User Details' : 'Register New User'}
                    </Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body className="py-0">
                        <Row className="g-4">
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold">Username *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="johndoe"
                                        value={formData.username}
                                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                        required
                                        disabled={editMode}
                                        className="py-2"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold">Email Address *</Form.Label>
                                    <Form.Control
                                        type="email"
                                        placeholder="john@example.com"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        required
                                        className="py-2"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold">Full Name *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="John Doe"
                                        value={formData.full_name}
                                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                                        required
                                        className="py-2"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold">Access Role *</Form.Label>
                                    <Form.Select
                                        value={formData.role}
                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                        className="py-2"
                                    >
                                        <option value="staff">Staff - Inventory Management</option>
                                        <option value="admin">Administrator - System Control</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label className="fw-semibold">
                                        {editMode ? 'Change Password' : 'Password *'}
                                    </Form.Label>
                                    <Form.Control
                                        type="password"
                                        placeholder={editMode ? "Leave blank to keep current" : "Min. 6 characters"}
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        required={!editMode}
                                        className="py-2"
                                    />
                                </Form.Group>
                            </Col>
                            {!editMode && (
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label className="fw-semibold">Confirm Password *</Form.Label>
                                        <Form.Control
                                            type="password"
                                            placeholder="Repeat password"
                                            value={formData.confirm_password}
                                            onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })}
                                            required={!editMode}
                                            className="py-2"
                                        />
                                    </Form.Group>
                                </Col>
                            )}
                        </Row>
                        <div className="mt-3 small text-muted">
                            * Required fields
                        </div>
                    </Modal.Body>
                    <Modal.Footer className="border-0 pt-0 pb-4">
                        <Button variant="light" onClick={handleCloseModal} className="px-4">
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            type="submit"
                            className="px-4"
                            disabled={createMutation.isPending || updateMutation.isPending}
                        >
                            {createMutation.isPending || updateMutation.isPending ? (
                                <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Processing...
                                </>
                            ) : (
                                editMode ? 'Save Changes' : 'Create User'
                            )}
                        </Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </Container>
    );
};

export default Users;