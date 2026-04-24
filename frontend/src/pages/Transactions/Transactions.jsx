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
    Tabs,
    Tab
} from 'react-bootstrap';
import {
    FaPlus,
    FaSearch,
    FaFilter,
    FaEye,
    FaTrash,
    FaArrowUp,
    FaArrowDown
} from 'react-icons/fa';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { Helmet } from 'react-helmet-async';
import DatePicker from 'react-datepicker';
import { transactionAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import TransactionModal from '../../components/Transactions/TransactionModal';

const Transactions = () => {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [startDate, setStartDate] = useState(null);
    const [endDate, setEndDate] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [showModal, setShowModal] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [activeTab, setActiveTab] = useState('all');

    // Fetch transactions
    const {
        data: transactionsData,
        isLoading,
        refetch
    } = useQuery({
        queryKey: ['transactions', currentPage, search, typeFilter, startDate, endDate, activeTab],
        queryFn: () => transactionAPI.getTransactions({
            page: currentPage,
            limit: 10,
            search,
            type: activeTab === 'all' ? typeFilter : activeTab,
            startDate: startDate ? startDate.toISOString().split('T')[0] : '',
            endDate: endDate ? endDate.toISOString().split('T')[0] : ''
        }),
        placeholderData: (previousData) => previousData,
    });

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id) => transactionAPI.deleteTransaction(id),
        onSuccess: () => {
            toast.success('Transaction deleted successfully');
            queryClient.invalidateQueries({ queryKey: ['transactions'] });
            queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
            queryClient.invalidateQueries({ queryKey: ['lowStock'] });
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || 'Failed to delete transaction');
        }
    });

    const handleAddTransaction = () => {
        setSelectedTransaction(null);
        setShowModal(true);
    };

    const handleViewTransaction = (transaction) => {
        setSelectedTransaction(transaction);
        setShowModal(true);
    };

    const handleDeleteTransaction = async (id) => {
        if (window.confirm('Are you sure you want to delete this transaction?')) {
            await deleteMutation.mutateAsync(id);
        }
    };

    const handleResetFilters = () => {
        setSearch('');
        setTypeFilter('');
        setStartDate(null);
        setEndDate(null);
        setCurrentPage(1);
        setActiveTab('all');
    };

    const renderTypeBadge = (type) => {
        if (type === 'IN') {
            return (
                <Badge bg="success" className="d-flex align-items-center">
                    <FaArrowUp className="me-1" />
                    Stock In
                </Badge>
            );
        } else {
            return (
                <Badge bg="danger" className="d-flex align-items-center">
                    <FaArrowDown className="me-1" />
                    Stock Out
                </Badge>
            );
        }
    };

    if (isLoading) {
        return <LoadingSpinner />;
    }

    const { transactions } = transactionsData || {};

    return (
        <>
            <Helmet>
                <title>Transactions | Inventory Management</title>
            </Helmet>

            <Container fluid className="py-4">
                {/* Header */}
                <Row className="mb-4 align-items-center">
                    <Col>
                        <h1 className="h2 mb-0">Transaction History</h1>
                        <p className="text-muted mb-0">
                            Manage stock inflows and outflows
                        </p>
                    </Col>
                    <Col xs="auto">
                        <Button variant="primary" onClick={handleAddTransaction}>
                            <FaPlus className="me-2" />
                            New Transaction
                        </Button>
                    </Col>
                </Row>

                {/* Filters */}
                <Card className="mb-4 shadow-sm">
                    <Card.Body>
                        <Row className="g-3">
                            <Col md={3}>
                                <InputGroup>
                                    <InputGroup.Text>
                                        <FaSearch />
                                    </InputGroup.Text>
                                    <Form.Control
                                        placeholder="Search transactions..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                    />
                                </InputGroup>
                            </Col>
                            <Col md={2}>
                                <Form.Select
                                    value={typeFilter}
                                    onChange={(e) => setTypeFilter(e.target.value)}
                                >
                                    <option value="">All Types</option>
                                    <option value="IN">Stock In</option>
                                    <option value="OUT">Stock Out</option>
                                </Form.Select>
                            </Col>
                            <Col md={2}>
                                <DatePicker
                                    selected={startDate}
                                    onChange={setStartDate}
                                    placeholderText="Start Date"
                                    className="form-control"
                                    dateFormat="yyyy-MM-dd"
                                />
                            </Col>
                            <Col md={2}>
                                <DatePicker
                                    selected={endDate}
                                    onChange={setEndDate}
                                    placeholderText="End Date"
                                    className="form-control"
                                    dateFormat="yyyy-MM-dd"
                                />
                            </Col>
                            <Col md={3}>
                                <div className="d-flex gap-2">
                                    <Button variant="primary" onClick={() => setCurrentPage(1)}>
                                        <FaFilter className="me-2" />
                                        Apply
                                    </Button>
                                    <Button variant="outline-secondary" onClick={handleResetFilters}>
                                        Reset
                                    </Button>
                                </div>
                            </Col>
                        </Row>
                    </Card.Body>
                </Card>

                {/* Tabs */}
                <Tabs
                    activeKey={activeTab}
                    onSelect={(k) => setActiveTab(k)}
                    className="mb-4"
                >
                    <Tab eventKey="all" title="All Transactions" />
                    <Tab eventKey="IN" title="Stock In" />
                    <Tab eventKey="OUT" title="Stock Out" />
                </Tabs>

                {/* Transactions Table */}
                <Card className="shadow-sm">
                    <Card.Body className="p-0">
                        <div className="table-responsive">
                            <Table hover className="mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th>Date</th>
                                        <th>Transaction ID</th>
                                        <th>Product</th>
                                        <th>Type</th>
                                        <th>Quantity</th>
                                        <th>User</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {transactions?.map((transaction) => (
                                        <tr key={transaction.id}>
                                            <td>
                                                {new Date(transaction.transaction_date).toLocaleDateString()}
                                                <br />
                                                <small className="text-muted">
                                                    {new Date(transaction.transaction_date).toLocaleTimeString()}
                                                </small>
                                            </td>
                                            <td>
                                                <code>TX-{transaction.id.toString().padStart(6, '0')}</code>
                                            </td>
                                            <td>
                                                <div>
                                                    <strong>{transaction.product_name}</strong>
                                                    <br />
                                                    <small className="text-muted">
                                                        SKU: {transaction.product_sku}
                                                    </small>
                                                </div>
                                            </td>
                                            <td>{renderTypeBadge(transaction.transaction_type)}</td>
                                            <td>
                                                <span className={`fw-bold ${transaction.transaction_type === 'IN' ? 'text-success' : 'text-danger'}`}>
                                                    {transaction.transaction_type === 'IN' ? '+' : '-'}
                                                    {transaction.quantity}
                                                </span>
                                            </td>
                                            <td>{transaction.user_full_name}</td>
                                            <td>
                                                <div className="d-flex gap-1">
                                                    <Button
                                                        variant="outline-primary"
                                                        size="sm"
                                                        onClick={() => handleViewTransaction(transaction)}
                                                        title="View Details"
                                                    >
                                                        <FaEye />
                                                    </Button>
                                                    <Button
                                                        variant="outline-danger"
                                                        size="sm"
                                                        onClick={() => handleDeleteTransaction(transaction.id)}
                                                        title="Delete"
                                                        disabled={deleteMutation.isPending}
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
                        {(!transactions || transactions.length === 0) && (
                            <div className="text-center py-5">
                                <FaFilter size={48} className="text-muted mb-3" />
                                <h5>No transactions found</h5>
                                <p className="text-muted">
                                    {search || typeFilter || startDate || endDate
                                        ? 'Try changing your filters'
                                        : 'No transactions recorded yet'}
                                </p>
                                <Button variant="primary" onClick={handleAddTransaction}>
                                    <FaPlus className="me-2" />
                                    Create First Transaction
                                </Button>
                            </div>
                        )}
                    </Card.Body>
                </Card>
            </Container>

            {/* Transaction Modal */}
            <TransactionModal
                show={showModal}
                onHide={() => {
                    setShowModal(false);
                    setSelectedTransaction(null);
                }}
                transaction={selectedTransaction}
                onSuccess={() => {
                    setShowModal(false);
                    setCurrentPage(1); // Reset to page 1 to see the new transaction
                    refetch();
                }}
            />
        </>
    );
};

export default Transactions;