
import React from 'react';
import { Container, Card } from 'react-bootstrap';

const Settings = () => {
    return (
        <Container fluid className="p-4">
            <h2 className="mb-4">Settings</h2>
            <Card className="shadow-sm">
                <Card.Body>
                    <p>System settings will be available here.</p>
                </Card.Body>
            </Card>
        </Container>
    );
};

export default Settings;
