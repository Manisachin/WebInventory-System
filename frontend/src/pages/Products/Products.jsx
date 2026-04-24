import React, { useState } from 'react';
import {
    Container,
    Row,
    Col,
    Card,
    Table,
    Button,
    Form,
    InputGroup,
    Badge,
    Dropdown,
    Pagination,
    Alert
} from 'react-bootstrap';
import {
    FaPlus,
    FaEdit,
    FaTrash,
    FaEye,
    FaSearch,
    FaFilter,
    FaSync,
    FaBox
} from 'react-icons/fa';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { Helmet } from 'react-helmet-async';
import { productAPI, categoryAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import ProductModal from '../../components/Products/ProductModal';
import DeleteConfirmation from '../../components/Common/DeleteConfirmation';
import { useSocket } from '../../context/SocketContext';

const Products = () => {
    const queryClient = useQueryClient();
    const socket = useSocket();

    // specific socket listener for products page
    React.useEffect(() => {
        if (!socket) return;

        const handleProductUpdate = () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['categories'] });
        };

        socket.on('product_updated', handleProductUpdate);

        return () => {
            socket.off('product_updated', handleProductUpdate);
        };
    }, [socket, queryClient]);

    // State
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [stockFilter, setStockFilter] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [showModal, setShowModal] = useState(false);
    const [isViewMode, setIsViewMode] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [sortBy, setSortBy] = useState('id');
    const [sortOrder, setSortOrder] = useState('desc');

    // Fetch products
    const {
        data: productsData,
        isLoading,
        isError,
        refetch
    } = useQuery({
        queryKey: ['products', currentPage, search, categoryFilter, stockFilter, sortBy, sortOrder],
        queryFn: () => productAPI.getProducts({
            page: currentPage,
            limit: 10,
            search,
            category: categoryFilter,
            stockStatus: stockFilter,
            sortBy,
            sortOrder
        }),
        placeholderData: (previousData) => previousData,
        staleTime: 300000,
    });

    // Fetch categories for filter
    const { data: categories = [] } = useQuery({
        queryKey: ['categories'],
        queryFn: async () => {
            const response = await categoryAPI.getCategories();
            return response.categories || [];
        }
    });

    // Delete product mutation
    const deleteMutation = useMutation({
        mutationFn: (id) => productAPI.deleteProduct(id),
        onSuccess: () => {
            toast.success('Product deleted successfully');
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
            queryClient.invalidateQueries({ queryKey: ['lowStock'] });
            queryClient.invalidateQueries({ queryKey: ['categoryDistribution'] });
            setShowDeleteModal(false);
            setSelectedProduct(null);
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to delete product');
        }
    });

    // Handlers
    const handleSearch = (e) => {
        e.preventDefault();
        setCurrentPage(1);
        refetch();
    };

    const handleReset = () => {
        setSearch('');
        setCategoryFilter('');
        setStockFilter('');
        setCurrentPage(1);
        setSortBy('name');
        setSortOrder('asc');
    };

    const handleAddProduct = () => {
        setSelectedProduct(null);
        setIsViewMode(false);
        setShowModal(true);
    };

    const handleEditProduct = (product) => {
        setSelectedProduct(product);
        setIsViewMode(false);
        setShowModal(true);
    };

    const handleDeleteProduct = (product) => {
        setSelectedProduct(product);
        setShowDeleteModal(true);
    };

    const confirmDelete = () => {
        if (selectedProduct) {
            deleteMutation.mutate(selectedProduct.id);
        }
    };

    const handleViewProduct = (product) => {
        setSelectedProduct(product);
        setIsViewMode(true);
        setShowModal(true);
    };


    const handleSort = (column) => {
        if (sortBy === column) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortBy(column);
            setSortOrder('asc');
        }
    };

    // Render stock status badge
    const renderStockStatus = (stock, reorderLevel) => {
        if (stock === 0) {
            return <Badge bg="danger">Out of Stock</Badge>;
        } else if (stock <= reorderLevel) {
            return <Badge bg="warning">Low Stock</Badge>;
        } else {
            return <Badge bg="success">In Stock</Badge>;
        }
    };

    // Render loading
    if (isLoading) {
        return <LoadingSpinner />;
    }

    // Render error
    if (isError) {
        return (
            <Container className="py-5">
                <Alert variant="danger">
                    Failed to load products. Please try again.
                </Alert>
                <Button onClick={() => refetch()}>
                    Retry
                </Button>
            </Container>
        );
    }

    const { products, pagination } = productsData || {};

    return (
        <>
            <Helmet>
                <title>Products | Inventory Management</title>
            </Helmet>

            <Container fluid className="py-4">
                {/* Header */}
                <Row className="mb-4 align-items-center">
                    <Col>
                        <h1 className="h2 mb-0">
                            <FaBox className="me-2 text-primary" />
                            Products Management
                        </h1>
                        <p className="text-muted mb-0">
                            Total {pagination?.total || 0} products
                        </p>
                    </Col>
                    <Col xs="auto">
                        <div className="d-flex gap-2">
                            <Button variant="outline-primary" onClick={handleAddProduct}>
                                <FaPlus className="me-2" />
                                Add Product
                            </Button>
                        </div>
                    </Col>
                </Row>

                {/* Filters */}
                <Card className="mb-4 shadow-sm">
                    <Card.Body>
                        <Form onSubmit={handleSearch}>
                            <Row className="g-3">
                                <Col md={4}>
                                    <InputGroup>
                                        <InputGroup.Text>
                                            <FaSearch />
                                        </InputGroup.Text>
                                        <Form.Control
                                            placeholder="Search products..."
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                        />
                                    </InputGroup>
                                </Col>
                                <Col md={3}>
                                    <Form.Select
                                        value={categoryFilter}
                                        onChange={(e) => setCategoryFilter(e.target.value)}
                                    >
                                        <option value="">All Categories</option>
                                        {categories.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                    </Form.Select>
                                </Col>
                                <Col md={3}>
                                    <Form.Select
                                        value={stockFilter}
                                        onChange={(e) => setStockFilter(e.target.value)}
                                    >
                                        <option value="">All Stock Status</option>
                                        <option value="low">Low Stock</option>
                                        <option value="out">Out of Stock</option>
                                        <option value="normal">In Stock</option>
                                    </Form.Select>
                                </Col>
                                <Col md={2}>
                                    <div className="d-flex gap-2">
                                        <Button type="submit" variant="primary">
                                            <FaFilter className="me-2" />
                                            Filter
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline-secondary"
                                            onClick={handleReset}
                                        >
                                            <FaSync />
                                        </Button>
                                    </div>
                                </Col>
                            </Row>
                        </Form>
                    </Card.Body>
                </Card>

                {/* Products Table */}
                <Card className="shadow-sm">
                    <Card.Header className="bg-white border-bottom-0">
                        <div className="d-flex justify-content-between align-items-center">
                            <h5 className="mb-0">Products List</h5>
                            <div className="d-flex gap-2">
                                <Dropdown>
                                    <Dropdown.Toggle variant="outline-secondary" size="sm">
                                        Sort
                                    </Dropdown.Toggle>
                                    <Dropdown.Menu>
                                        <Dropdown.Item onClick={() => handleSort('name')}>
                                            Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                                        </Dropdown.Item>
                                        <Dropdown.Item onClick={() => handleSort('current_stock')}>
                                            Stock {sortBy === 'current_stock' && (sortOrder === 'asc' ? '↑' : '↓')}
                                        </Dropdown.Item>
                                        <Dropdown.Item onClick={() => handleSort('unit_price')}>
                                            Price {sortBy === 'unit_price' && (sortOrder === 'asc' ? '↑' : '↓')}
                                        </Dropdown.Item>
                                    </Dropdown.Menu>
                                </Dropdown>
                            </div>
                        </div>
                    </Card.Header>
                    <Card.Body className="p-0">
                        <div className="table-responsive">
                            <Table hover className="mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th>ID</th>
                                        <th>Product</th>
                                        <th>Category</th>
                                        <th>Stock</th>
                                        <th>Price</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products?.map((product) => (
                                        <tr key={product.id}>
                                            <td>
                                                <code>{product.sku}</code>
                                            </td>
                                            <td>
                                                <div className="d-flex align-items-center">
                                                    <div className="flex-shrink-0">
                                                        <div className="avatar-sm">
                                                            <div className="avatar-title bg-light text-primary rounded">
                                                                <FaBox />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex-grow-1 ms-3">
                                                        <h6 className="mb-0">{product.name}</h6>
                                                        <small className="text-muted">
                                                            {product.description?.substring(0, 50)}...
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>{product.category_name}</td>
                                            <td>
                                                <div>
                                                    <strong>{product.current_stock}</strong>
                                                    <small className="text-muted d-block">
                                                        Reorder: {product.reorder_level}
                                                    </small>
                                                </div>
                                            </td>
                                            <td>
                                                <strong className="text-success">
                                                    ₹{product.unit_price.toLocaleString()}
                                                </strong>
                                            </td>
                                            <td>
                                                {renderStockStatus(product.current_stock, product.reorder_level)}
                                            </td>
                                            <td>
                                                <div className="d-flex gap-1">
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={() => handleViewProduct(product)}
                                                        title="View"
                                                    >
                                                        <FaEye />
                                                    </Button>
                                                    <Button
                                                        variant="outline-success"
                                                        size="sm"
                                                        onClick={() => handleEditProduct(product)}
                                                        title="Edit"
                                                    >
                                                        <FaEdit />
                                                    </Button>
                                                    <Button
                                                        variant="outline-danger"
                                                        size="sm"
                                                        onClick={() => handleDeleteProduct(product)}
                                                        title="Delete"
                                                    >
                                                        <FaTrash />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        </div>

                        {/* Empty State */}
                        {(!products || products.length === 0) && (
                            <div className="text-center py-5">
                                <FaBox size={48} className="text-muted mb-3" />
                                <h5>No products found</h5>
                                <p className="text-muted">
                                    {search || categoryFilter || stockFilter
                                        ? 'Try changing your filters'
                                        : 'Get started by adding your first product'}
                                </p>
                                <Button variant="primary" onClick={handleAddProduct}>
                                    <FaPlus className="me-2" />
                                    Add Product
                                </Button>
                            </div>
                        )}
                    </Card.Body>

                    {/* Pagination */}
                    {pagination && pagination.totalPages > 1 && (
                        <Card.Footer className="bg-white border-top-0">
                            <div className="d-flex justify-content-between align-items-center">
                                <div>
                                    Showing {products?.length} of {pagination.total} products
                                </div>
                                <Pagination className="mb-0">
                                    <Pagination.Prev
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                    />
                                    {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                                        let pageNum;
                                        if (pagination.totalPages <= 5) {
                                            pageNum = i + 1;
                                        } else if (currentPage <= 3) {
                                            pageNum = i + 1;
                                        } else if (currentPage >= pagination.totalPages - 2) {
                                            pageNum = pagination.totalPages - 4 + i;
                                        } else {
                                            pageNum = currentPage - 2 + i;
                                        }

                                        return (
                                            <Pagination.Item
                                                key={pageNum}
                                                active={pageNum === currentPage}
                                                onClick={() => setCurrentPage(pageNum)}
                                            >
                                                {pageNum}
                                            </Pagination.Item>
                                        );
                                    })}
                                    <Pagination.Next
                                        onClick={() => setCurrentPage(p => Math.min(pagination.totalPages, p + 1))}
                                        disabled={currentPage === pagination.totalPages}
                                    />
                                </Pagination>
                            </div>
                        </Card.Footer>
                    )}
                </Card>
            </Container>

            {/* Product Modal */}
            <ProductModal
                show={showModal}
                onHide={() => setShowModal(false)}
                product={selectedProduct}
                isViewMode={isViewMode}
                onSuccess={() => {
                    setShowModal(false);
                    refetch();
                    queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
                    queryClient.invalidateQueries({ queryKey: ['lowStock'] });
                    queryClient.invalidateQueries({ queryKey: ['categoryDistribution'] });
                }}
            />


            {/* Delete Confirmation Modal */}
            <DeleteConfirmation
                show={showDeleteModal}
                onHide={() => {
                    setShowDeleteModal(false);
                    setSelectedProduct(null);
                }}
                onConfirm={confirmDelete}
                title="Delete Product"
                message={`Are you sure you want to delete "${selectedProduct?.name}"? This action cannot be undone.`}
                isLoading={deleteMutation.isPending}
            />
        </>
    );
};

export default Products;