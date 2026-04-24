import React from 'react';
import { Spinner, Container } from 'react-bootstrap';

const LoadingSpinner = ({ fullScreen = false, message = 'Loading...' }) => {
    if (fullScreen) {
        return (
            <div className="loading-overlay">
                <Container className="text-center d-flex flex-column justify-content-center align-items-center min-vh-100">
                    <Spinner animation="border" role="status" variant="primary">
                        <span className="visually-hidden">Loading...</span>
                    </Spinner>
                    <p className="mt-3 text-muted">{message}</p>
                </Container>
            </div>
        );
    }

    return (
        <div className="text-center py-5">
            <Spinner animation="border" role="status" variant="primary">
                <span className="visually-hidden">Loading...</span>
            </Spinner>
            <p className="mt-2 text-muted">{message}</p>
        </div>
    );
};

export default LoadingSpinner;