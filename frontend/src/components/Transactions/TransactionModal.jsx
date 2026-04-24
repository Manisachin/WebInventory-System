import React, { useState, useEffect } from 'react';
import { Modal, Button, Form, Row, Col } from 'react-bootstrap';
import { FaSave, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productAPI, transactionAPI } from '../../services/api';

const TransactionModal = ({ show, onHide, transaction, onSuccess }) => {
    const queryClient = useQueryClient();

    // Fetch all products for the dropdown
    const { data: productsData } = useQuery({
        queryKey: ['products', 'all'],
        queryFn: () => productAPI.getProducts({ limit: 1000 }), // Large limit to get all
        enabled: show
    });

    const products = productsData?.products || [];

    const [formData, setFormData] = useState({
        product_id: '',
        quantity: '',
        transaction_type: 'IN',
        notes: '',
        reference_no: ''
    });

    // Create mutation
    const createMutation = useMutation({
        mutationFn: (data) => transactionAPI.createTransaction(data),
        onSuccess: () => {
            toast.success('Transaction recorded successfully');
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
            onSuccess();
            onHide();
        },
        onError: (error) => {
            console.error('Transaction create error:', error);
            toast.error(error.response?.data?.message || 'Failed to record transaction');
        }
    });

    // Update mutation
    const updateMutation = useMutation({
        mutationFn: ({ id, data }) => transactionAPI.updateTransaction(id, data),
        onSuccess: () => {
            toast.success('Transaction updated successfully');
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            onSuccess();
            onHide();
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to update transaction');
        }
    });

    useEffect(() => {
        if (transaction) {
            setFormData({
                product_id: transaction.product_id || '',
                quantity: transaction.quantity || '',
                transaction_type: transaction.transaction_type || 'IN',
                notes: transaction.notes || '',
                reference_no: transaction.reference_no || ''
            });
        } else {
            setFormData({
                product_id: '',
                quantity: '',
                transaction_type: 'IN',
                notes: '',
                reference_no: ''
            });
        }
    }, [transaction, show]);

    const handleSubmit = (e) => {
        e.preventDefault();

        if (transaction) {
            updateMutation.mutate({
                id: transaction.id,
                data: {
                    notes: formData.notes,
                    reference_no: formData.reference_no
                }
            });
            return;
        }

        if (!formData.product_id) {
            toast.error('Please select a product');
            return;
        }

        if (!formData.quantity || formData.quantity <= 0) {
            toast.error('Please enter a valid quantity');
            return;
        }

        const selectedProduct = products.find(p => p.id === parseInt(formData.product_id));

        if (formData.transaction_type === 'OUT' && selectedProduct) {
            if (parseInt(formData.quantity) > selectedProduct.current_stock) {
                toast.error(`Insufficient stock. Available: ${selectedProduct.current_stock}`);
                return;
            }
        }

        createMutation.mutate({
            ...formData,
            product_id: parseInt(formData.product_id),
            quantity: parseInt(formData.quantity)
        });
    };

    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    {transaction ? 'Edit Transaction' : 'New Transaction'}
                </Modal.Title>
            </Modal.Header>
            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    <Row className="g-3">
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Product *</Form.Label>
                                <Form.Select
                                    value={formData.product_id}
                                    onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                                    required
                                    disabled={!!transaction}
                                >
                                    <option value="">Select Product</option>
                                    {products.map(product => (
                                        <option key={product.id} value={product.id}>
                                            {product.name} (Stock: {product.current_stock})
                                        </option>
                                    ))}
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Transaction Type *</Form.Label>
                                <Form.Select
                                    value={formData.transaction_type}
                                    onChange={(e) => setFormData({ ...formData, transaction_type: e.target.value })}
                                    required
                                    disabled={!!transaction}
                                >
                                    <option value="IN">Stock In (Purchase/Supply)</option>
                                    <option value="OUT">Stock Out (Sale/Usage)</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Quantity *</Form.Label>
                                <Form.Control
                                    type="number"
                                    min="1"
                                    value={formData.quantity}
                                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                    required
                                    disabled={!!transaction}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Reference Number</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="PO-123, Invoice-456, etc."
                                    value={formData.reference_no}
                                    onChange={(e) => setFormData({ ...formData, reference_no: e.target.value })}
                                />
                            </Form.Group>
                        </Col>

                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>Notes</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    placeholder="Additional notes about this transaction..."
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide}>
                        <FaTimes className="me-2" />
                        Cancel
                    </Button>
                    <Button variant="primary" type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                        {createMutation.isPending || updateMutation.isPending ? (
                            <>
                                <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                                Saving...
                            </>
                        ) : (
                            <>
                                <FaSave className="me-2" />
                                {transaction ? 'Update' : 'Save'} Transaction
                            </>
                        )}
                    </Button>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default TransactionModal;