
import React from 'react';
import { Container, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const NotFound = () => {
    return (
        <Container className="d-flex flex-column align-items-center justify-content-center vh-100">
            <h1 className="display-1 fw-bold">404</h1>
            <h2 className="mb-4">Page Not Found</h2>
            <p className="mb-4">The page you are looking for does not exist.</p>
            <Link to="/">
                <Button variant="primary">Go to Dashboard</Button>
            </Link>
        </Container>
    );
};

export default NotFound;
