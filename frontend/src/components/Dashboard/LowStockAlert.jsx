import React from 'react';
import { Card, ListGroup, Badge, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FaExclamationTriangle } from 'react-icons/fa';

const LowStockAlert = ({ products = [] }) => {
    return (
        <Card className="shadow-sm mb-4 border-warning">
            <Card.Header className="bg-warning text-dark py-3 d-flex justify-content-between align-items-center">
                <h5 className="mb-0">
                    <FaExclamationTriangle className="me-2" />
                    Low Stock Alerts
                </h5>
                <Badge bg="dark">{products.length} Items</Badge>
            </Card.Header>
            <Card.Body className="p-0">
                <ListGroup variant="flush">
                    {products.length > 0 ? (
                        products.map((product) => (
                            <ListGroup.Item key={product.id} className="d-flex justify-content-between align-items-center py-3">
                                <div>
                                    <h6 className="mb-0">{product.name}</h6>
                                    <small className="text-muted">SKU: {product.sku} | Category: {product.category_name}</small>
                                </div>
                                <div className="text-end">
                                    <div className="mb-1">
                                        <Badge bg="danger">Stock: {product.current_stock}</Badge>
                                        <Badge bg="secondary" className="ms-2">Min: {product.reorder_level}</Badge>
                                    </div>
                                    <Button as={Link} to={`/products/edit/${product.id}`} variant="outline-primary" size="sm">
                                        Restock
                                    </Button>
                                </div>
                            </ListGroup.Item>
                        ))
                    ) : (
                        <ListGroup.Item className="text-center text-muted py-4">
                            No low stock alerts
                        </ListGroup.Item>
                    )}
                </ListGroup>
            </Card.Body>
        </Card>
    );
};

export default LowStockAlert;
