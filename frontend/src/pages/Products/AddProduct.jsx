
import React from 'react';
import { Container, Card } from 'react-bootstrap';

const AddProduct = () => {
    return (
        <Container fluid className="p-4">
            <h2 className="mb-4">Add Product</h2>
            <Card className="shadow-sm">
                <Card.Body>
                    <p>Product addition form will be here.</p>
                </Card.Body>
            </Card>
        </Container>
    );
};

export default AddProduct;
