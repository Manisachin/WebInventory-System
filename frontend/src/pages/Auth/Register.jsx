import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Container, Row, Col, Card, Form, Button, Alert, InputGroup } from 'react-bootstrap';
import { FaUser, FaLock, FaEnvelope, FaUserEdit, FaUserPlus } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const Register = () => {
    const navigate = useNavigate();
    const { register } = useAuth();

    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        full_name: '',
        role: 'staff' // Default role
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation
        if (formData.password !== formData.confirmPassword) {
            return setError('Passwords do not match');
        }

        setLoading(true);
        setError('');

        try {
            const result = await register({
                username: formData.username,
                email: formData.email,
                password: formData.password,
                full_name: formData.full_name,
                role: formData.role
            });

            if (result.success) {
                navigate('/login');
            } else {
                setError(result.error || 'Registration failed');
            }
        } catch (err) {
            console.error('Registration error details:', err);
            const errMsg = err.response?.data?.message || err.message || 'Something went wrong. Please try again.';
            setError(errMsg);
            toast.error(errMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container fluid className="vh-100 bg-light d-flex align-items-center justify-content-center py-5">
            <Row className="w-100 justify-content-center">
                <Col md={8} lg={5}>
                    <Card className="shadow-lg border-0">
                        <Card.Body className="p-5">
                            <div className="text-center mb-4">
                                <div className="bg-primary text-white rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                                    style={{ width: '60px', height: '60px' }}>
                                    <FaUserPlus size={30} />
                                </div>
                                <h2 className="fw-bold">Create Account</h2>
                                <p className="text-muted">Register to access the inventory system</p>
                            </div>

                            {error && <Alert variant="danger" className="py-2">{error}</Alert>}

                            <Form onSubmit={handleSubmit}>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3" controlId="full_name">
                                            <Form.Label>Full Name</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-white border-end-0">
                                                    <FaUserEdit className="text-muted" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    name="full_name"
                                                    placeholder="John Doe"
                                                    value={formData.full_name}
                                                    onChange={handleChange}
                                                    className="border-start-0 ps-0"
                                                    required
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3" controlId="username">
                                            <Form.Label>Username</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-white border-end-0">
                                                    <FaUser className="text-muted" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="text"
                                                    name="username"
                                                    placeholder="johndoe"
                                                    value={formData.username}
                                                    onChange={handleChange}
                                                    className="border-start-0 ps-0"
                                                    required
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Form.Group className="mb-3" controlId="email">
                                    <Form.Label>Email Address</Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text className="bg-white border-end-0">
                                            <FaEnvelope className="text-muted" />
                                        </InputGroup.Text>
                                        <Form.Control
                                            type="email"
                                            name="email"
                                            placeholder="john@example.com"
                                            value={formData.email}
                                            onChange={handleChange}
                                            className="border-start-0 ps-0"
                                            required
                                        />
                                    </InputGroup>
                                </Form.Group>

                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3" controlId="password">
                                            <Form.Label>Password</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-white border-end-0">
                                                    <FaLock className="text-muted" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="password"
                                                    name="password"
                                                    placeholder="Enter password"
                                                    value={formData.password}
                                                    onChange={handleChange}
                                                    className="border-start-0 ps-0"
                                                    required
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3" controlId="confirmPassword">
                                            <Form.Label>Confirm Password</Form.Label>
                                            <InputGroup>
                                                <InputGroup.Text className="bg-white border-end-0">
                                                    <FaLock className="text-muted" />
                                                </InputGroup.Text>
                                                <Form.Control
                                                    type="password"
                                                    name="confirmPassword"
                                                    placeholder="Repeat password"
                                                    value={formData.confirmPassword}
                                                    onChange={handleChange}
                                                    className="border-start-0 ps-0"
                                                    required
                                                />
                                            </InputGroup>
                                        </Form.Group>
                                    </Col>
                                </Row>

                                <Button
                                    variant="primary"
                                    type="submit"
                                    className="w-100 py-2 fw-bold mt-3"
                                    disabled={loading}
                                >
                                    {loading ? 'Creating Account...' : 'Register Now'}
                                </Button>
                            </Form>

                            <div className="text-center mt-4 text-muted">
                                <p className="mb-0">Already have an account? <Link to="/login" className="text-primary text-decoration-none fw-bold">Login Here</Link></p>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default Register;
