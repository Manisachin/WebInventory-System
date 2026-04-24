import React, { useState } from 'react';
import {
    Modal,
    Button,
    Form,
    Row,
    Col,
    Spinner
} from 'react-bootstrap';
import { FaSave, FaTimes } from 'react-icons/fa';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { productAPI, categoryAPI } from '../../services/api';
import { useQuery } from '@tanstack/react-query';

const ProductModal = ({ show, onHide, product, onSuccess, isViewMode = false }) => {
    const [isLoading, setIsLoading] = useState(false);

    // Fetch categories
    const { data: categories = [] } = useQuery({
        queryKey: ['categories'],
        queryFn: async () => {
            const response = await categoryAPI.getCategories();
            return response.categories || [];
        }
    });



    // Validation schema
    const validationSchema = Yup.object({
        sku: Yup.string()
            .required('SKU is required')
            .min(3, 'SKU must be at least 3 characters')
            .max(50, 'SKU cannot exceed 50 characters'),
        name: Yup.string()
            .required('Product name is required')
            .min(3, 'Product name must be at least 3 characters')
            .max(200, 'Product name cannot exceed 200 characters'),
        description: Yup.string()
            .max(1000, 'Description cannot exceed 1000 characters'),
        category_id: Yup.number()
            .nullable(),
        unit_price: Yup.number()
            .required('Unit price is required')
            .min(0, 'Unit price cannot be negative')
            .max(9999999.99, 'Price is too high'),
        reorder_level: Yup.number()
            .required('Reorder level is required')
            .min(0, 'Reorder level cannot be negative')
            .integer('Reorder level must be a whole number'),
        supplier: Yup.string()
            .max(200, 'Supplier name cannot exceed 200 characters')
    });

    // Formik setup
    const formik = useFormik({
        initialValues: {
            sku: product?.sku || '',
            name: product?.name || '',
            description: product?.description || '',
            category_id: product?.category_id || '',
            unit_price: product?.unit_price || '',
            reorder_level: product?.reorder_level || 10,
            supplier: product?.supplier || ''
        },
        validationSchema,
        enableReinitialize: true,
        onSubmit: async (values) => {
            if (isViewMode) return;
            try {
                setIsLoading(true);

                const productData = {
                    ...values,
                    category_id: values.category_id || null,
                    unit_price: parseFloat(values.unit_price),
                    reorder_level: parseInt(values.reorder_level)
                };

                let response;
                if (product) {
                    // Update existing product
                    response = await productAPI.updateProduct(product.id, productData);
                } else {
                    // Create new product
                    response = await productAPI.createProduct(productData);
                }

                if (response.success) {
                    toast.success(response.message || 'Operation successful');
                    onSuccess();
                    onHide();
                }
            } catch (error) {
                const message = error.response?.data?.message || 'Operation failed';
                toast.error(message);
            } finally {
                setIsLoading(false);
            }
        }
    });

    const modalTitle = isViewMode ? 'Product Details' : (product ? 'Edit Product' : 'Add New Product');

    return (
        <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>{modalTitle}</Modal.Title>
            </Modal.Header>
            <Form onSubmit={formik.handleSubmit}>
                <Modal.Body>
                    <fieldset disabled={isViewMode}>
                        <Row className="g-3">
                            {/* SKU */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>SKU *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="sku"
                                        placeholder="e.g., PROD-001"
                                        value={formik.values.sku}
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        isInvalid={formik.touched.sku && !!formik.errors.sku}
                                        disabled={!!product}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formik.errors.sku}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>

                            {/* Product Name */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Product Name *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="name"
                                        placeholder="Enter product name"
                                        value={formik.values.name}
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        isInvalid={formik.touched.name && !!formik.errors.name}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formik.errors.name}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>

                            {/* Category */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Category</Form.Label>
                                    <Form.Select
                                        name="category_id"
                                        value={formik.values.category_id}
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        isInvalid={formik.touched.category_id && !!formik.errors.category_id}
                                    >
                                        <option value="">Select Category</option>
                                        {categories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                    <Form.Control.Feedback type="invalid">
                                        {formik.errors.category_id}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>

                            {/* Unit Price */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Unit Price (₹) *</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="unit_price"
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        value={formik.values.unit_price}
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        isInvalid={formik.touched.unit_price && !!formik.errors.unit_price}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formik.errors.unit_price}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>

                            {/* Reorder Level */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Reorder Level *</Form.Label>
                                    <Form.Control
                                        type="number"
                                        name="reorder_level"
                                        placeholder="10"
                                        min="0"
                                        value={formik.values.reorder_level}
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        isInvalid={formik.touched.reorder_level && !!formik.errors.reorder_level}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formik.errors.reorder_level}
                                    </Form.Control.Feedback>
                                    <Form.Text className="text-muted">
                                        Alert when stock reaches this level
                                    </Form.Text>
                                </Form.Group>
                            </Col>

                            {/* Supplier */}
                            <Col md={6}>
                                <Form.Group>
                                    <Form.Label>Supplier</Form.Label>
                                    <Form.Control
                                        type="text"
                                        name="supplier"
                                        placeholder="Supplier name"
                                        value={formik.values.supplier}
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        isInvalid={formik.touched.supplier && !!formik.errors.supplier}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formik.errors.supplier}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>

                            {/* Description */}
                            <Col md={12}>
                                <Form.Group>
                                    <Form.Label>Description</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        name="description"
                                        rows={3}
                                        placeholder="Product description..."
                                        value={formik.values.description}
                                        onChange={formik.handleChange}
                                        onBlur={formik.handleBlur}
                                        isInvalid={formik.touched.description && !!formik.errors.description}
                                    />
                                    <Form.Control.Feedback type="invalid">
                                        {formik.errors.description}
                                    </Form.Control.Feedback>
                                </Form.Group>
                            </Col>

                            {/* Current Stock (for editing) */}
                            {product && (
                                <Col md={6}>
                                    <Form.Group>
                                        <Form.Label>Current Stock</Form.Label>
                                        <Form.Control
                                            type="text"
                                            value={product.current_stock}
                                            disabled
                                            readOnly
                                        />
                                        <Form.Text className="text-muted">
                                            Stock can only be updated through transactions
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            )}
                        </Row>
                    </fieldset>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={onHide} disabled={isLoading}>
                        <FaTimes className="me-2" />
                        {isViewMode ? 'Close' : 'Cancel'}
                    </Button>
                    {!isViewMode && (
                        <Button type="submit" variant="primary" disabled={isLoading}>
                            {isLoading ? (
                                <>
                                    <Spinner
                                        as="span"
                                        animation="border"
                                        size="sm"
                                        role="status"
                                        aria-hidden="true"
                                        className="me-2"
                                    />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <FaSave className="me-2" />
                                    {product ? 'Update Product' : 'Create Product'}
                                </>
                            )}
                        </Button>
                    )}
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default ProductModal;