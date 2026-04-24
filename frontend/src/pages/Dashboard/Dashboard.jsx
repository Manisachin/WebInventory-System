import React, { useState } from 'react';
import {
    Container,
    Row,
    Col,
    Card,
    Table,
    Badge,
    Button,
    Form,
    InputGroup,
} from 'react-bootstrap';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell,
    ResponsiveContainer
} from "recharts";
import {
    FaBox,
    FaRupeeSign,
    FaExclamationTriangle,
    FaExchangeAlt,
    FaChartLine,
    FaSearch,
    FaFilter
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useQuery } from "@tanstack/react-query";
import { dashboardAPI, productAPI } from "../../services/api";
import LoadingSpinner from "../../components/Common/LoadingSpinner";
import { useSocket } from '../../context/SocketContext';
import { useQueryClient } from '@tanstack/react-query';
import { Helmet } from "react-helmet-async";
import { FaDatabase } from "react-icons/fa";
import { useAuth } from '../../context/AuthContext';

import StatCard from '../../components/Dashboard/StatCard';
import LowStockAlert from '../../components/Dashboard/LowStockAlert';

const Dashboard = () => {
    const [dateRange, setDateRange] = useState({
        start: new Date(new Date().setDate(new Date().getDate() - 30)),
        end: new Date()
    });
    const [searchTerm, setSearchTerm] = useState('');

    const socket = useSocket();
    const queryClient = useQueryClient();
    const { user } = useAuth();

    // Listen for real-time updates
    React.useEffect(() => {
        if (!socket) return;

        const handleTransaction = (data) => {
            toast.info(`New transaction: ${data.type} ${data.quantity} items (ID: ${data.id})`);
            queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
            queryClient.invalidateQueries({ queryKey: ['recentTransactions'] });
            queryClient.invalidateQueries({ queryKey: ['monthlyData'] });
            queryClient.invalidateQueries({ queryKey: ['lowStock'] });
        };

        const handleProductUpdate = (data) => {
            // Optional: toast.info(`Product updated: ${data.action}`);
            queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
            queryClient.invalidateQueries({ queryKey: ['categoryDistribution'] });
            queryClient.invalidateQueries({ queryKey: ['lowStock'] });
        };

        socket.on('transaction_created', handleTransaction);
        socket.on('product_updated', handleProductUpdate);

        return () => {
            socket.off('transaction_created', handleTransaction);
            socket.off('product_updated', handleProductUpdate);
        };
    }, [socket, queryClient]);

    // Fetch dashboard data using React Query
    const {
        data: statsData,
        isLoading: statsLoading,
        isError: isStatsError,
        refetch: refetchStats
    } = useQuery({
        queryKey: ['dashboardStats'],
        queryFn: async () => {
            const response = await dashboardAPI.getStats();
            return response.success ? response : { ...response, data: response }; // Handle both structures
        },
        staleTime: 300000,
    });

    const {
        data: monthlyDataResponse,
        isLoading: monthlyLoading,
        isError: isMonthlyError
    } = useQuery({
        queryKey: ['monthlyData'],
        queryFn: dashboardAPI.getMonthlyData
    });

    const {
        data: recentTransactionsResponse,
        isLoading: transactionsLoading,
        isError: isTransactionsError
    } = useQuery({
        queryKey: ['recentTransactions'],
        queryFn: dashboardAPI.getRecentTransactions
    });

    const {
        data: lowStockResponse,
        isError: isLowStockError,
        refetch: refetchLowStock
    } = useQuery({
        queryKey: ['lowStock'],
        queryFn: productAPI.getLowStock
    });

    const {
        data: categoryDataResponse,
        isError: isCategoryError
    } = useQuery({
        queryKey: ['categoryDistribution'],
        queryFn: dashboardAPI.getCategoryDistribution
    });

    // Extract the actual data from API responses
    const categories = categoryDataResponse?.data || (Array.isArray(categoryDataResponse) ? categoryDataResponse : []);
    const stats = statsData?.data || statsData || {};
    const monthlyChartData = monthlyDataResponse?.data || (Array.isArray(monthlyDataResponse) ? monthlyDataResponse : []);
    const transactions = recentTransactionsResponse?.transactions || (Array.isArray(recentTransactionsResponse) ? recentTransactionsResponse : []);
    const lowStockProducts = lowStockResponse?.products || (Array.isArray(lowStockResponse) ? lowStockResponse : []);

    // Handle refresh
    const handleRefresh = () => {
        refetchStats();
        refetchLowStock();
        toast.info('Dashboard data refreshed');
    };


    const handleBackup = async () => {
        try {
            toast.info('Starting system backup...');
            await dashboardAPI.triggerBackup();
            toast.success('Backup process started in background');
        } catch (error) {
            toast.error('Failed to trigger backup');
        }
    };

    // Stats cards data
    const statCards = [
        {
            title: 'Total Products',
            value: stats?.totalProducts || 0,
            icon: <FaBox className="text-primary" size={24} />,
            color: 'primary',
            change: '+12%',
            description: 'From last month'
        },
        {
            title: 'Stock Value',
            value: `₹${(stats?.totalStockValue || 0).toLocaleString()}`,
            icon: <FaRupeeSign className="text-success" size={24} />,
            color: 'success',
            change: '+8%',
            description: 'From last month'
        },
        {
            title: 'Low Stock Items',
            value: stats?.lowStockItems || 0,
            icon: <FaExclamationTriangle className="text-warning" size={24} />,
            color: 'warning',
            change: '-3%',
            description: 'From last month'
        },
        {
            title: "Today's Transactions",
            value: stats?.todayTransactions || 0,
            icon: <FaExchangeAlt className="text-info" size={24} />,
            color: 'info',
            change: '+15%',
            description: 'From yesterday'
        }
    ];

    // Chart colors
    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

    if (statsLoading || monthlyLoading || transactionsLoading) {
        return <LoadingSpinner />;
    }

    return (
        <>
            <Helmet>
                <title>Dashboard | Inventory Management</title>
            </Helmet>

            <Container fluid className="py-4">
                {/* Header */}
                <Row className="mb-4 align-items-center">
                    <Col>
                        <h1 className="h2 mb-0">Dashboard <Badge bg="danger" className="align-middle" style={{ fontSize: '0.5em' }}>LIVE</Badge></h1>
                        <p className="text-muted mb-0">Real-time inventory overview and analytics</p>
                    </Col>
                    <Col xs="auto">
                        <div className="d-flex gap-2">
                            <Button variant="outline-primary" onClick={handleRefresh}>
                                Refresh
                            </Button>
                            {user?.role === 'admin' && (
                                <Button variant="outline-dark" onClick={handleBackup}>
                                    <FaDatabase className="me-2" />
                                    Backup
                                </Button>
                            )}
                        </div>
                    </Col>
                </Row>

                {/* Filters */}
                <Row className="mb-4">
                    <Col md={8}>
                        <InputGroup>
                            <InputGroup.Text>
                                <FaSearch />
                            </InputGroup.Text>
                            <Form.Control
                                placeholder="Search products, transactions..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            <Button variant="outline-secondary">
                                <FaFilter className="me-2" />
                                Filter
                            </Button>
                        </InputGroup>
                    </Col>
                    <Col md={4}>
                        <Form.Control
                            type="date"
                            value={dateRange.start.toISOString().split('T')[0]}
                            onChange={(e) => setDateRange({ ...dateRange, start: new Date(e.target.value) })}
                        />
                    </Col>
                </Row>

                {/* Stats Cards */}
                <Row className="g-4 mb-4">
                    {statCards.map((stat, index) => (
                        <Col key={index} xs={12} sm={6} md={3}>
                            <StatCard {...stat} />
                        </Col>
                    ))}
                </Row>

                {/* Low Stock Alerts */}
                {lowStockProducts && lowStockProducts.length > 0 && (
                    <Row className="mb-4">
                        <Col>
                            <LowStockAlert products={lowStockProducts} />
                        </Col>
                    </Row>
                )}

                {/* Charts */}
                <Row className="g-4 mb-4">
                    {/* Monthly Stock Movement */}
                    <Col xl={8} lg={7}>
                        <Card className="shadow-sm h-100">
                            <Card.Header className="bg-white border-bottom-0">
                                <div className="d-flex justify-content-between align-items-center">
                                    <h5 className="mb-0">
                                        <FaChartLine className="me-2 text-primary" />
                                        Monthly Stock Movement
                                    </h5>
                                    <Badge bg="light" text="dark">
                                        Last 6 Months
                                    </Badge>
                                </div>
                            </Card.Header>
                            <Card.Body>
                                <div style={{ height: '300px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <LineChart
                                            data={monthlyChartData}
                                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                            <XAxis
                                                dataKey="month"
                                                tick={{ fill: '#666' }}
                                                axisLine={{ stroke: '#ddd' }}
                                            />
                                            <YAxis
                                                tick={{ fill: '#666' }}
                                                axisLine={{ stroke: '#ddd' }}
                                            />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: 'white',
                                                    border: '1px solid #ddd',
                                                    borderRadius: '4px',
                                                    padding: '10px'
                                                }}
                                            />
                                            <Legend />
                                            <Line
                                                type="monotone"
                                                dataKey="stock_in"
                                                stroke="#8884d8"
                                                strokeWidth={2}
                                                dot={{ r: 4 }}
                                                activeDot={{ r: 6 }}
                                                name="Stock In"
                                            />
                                            <Line
                                                type="monotone"
                                                dataKey="stock_out"
                                                stroke="#82ca9d"
                                                strokeWidth={2}
                                                dot={{ r: 4 }}
                                                activeDot={{ r: 6 }}
                                                name="Stock Out"
                                            />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>

                    {/* Category Distribution */}
                    <Col xl={4} lg={5}>
                        <Card className="shadow-sm h-100">
                            <Card.Header className="bg-white border-bottom-0">
                                <h5 className="mb-0">Category Distribution</h5>
                            </Card.Header>
                            <Card.Body className="d-flex flex-column">
                                <div style={{ height: '250px' }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={categories}
                                                cx="50%"
                                                cy="50%"
                                                labelLine={false}
                                                label={({ name, percent }) =>
                                                    `${name}: ${(percent * 100).toFixed(0)}%`
                                                }
                                                outerRadius={80}
                                                fill="#8884d8"
                                                dataKey="value"
                                            >
                                                {categories.map((entry, index) => (
                                                    <Cell
                                                        key={`cell-${index}`}
                                                        fill={COLORS[index % COLORS.length]}
                                                    />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                formatter={(value) => [`${value} items`, 'Quantity']}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                                <div className="mt-3">
                                    <Row className="g-2">
                                        {categories.map((item, index) => (
                                            <Col xs={6} key={index}>
                                                <div className="d-flex align-items-center">
                                                    <div
                                                        className="rounded-circle me-2"
                                                        style={{
                                                            width: '12px',
                                                            height: '12px',
                                                            backgroundColor: COLORS[index % COLORS.length]
                                                        }}
                                                    />
                                                    <small className="text-truncate">{item.name}</small>
                                                </div>
                                            </Col>
                                        ))}
                                    </Row>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>

                {/* Recent Transactions & Quick Stats */}
                <Row className="g-4">
                    <Col lg={8}>
                        <Card className="shadow-sm">
                            <Card.Header className="bg-white">
                                <div className="d-flex justify-content-between align-items-center">
                                    <h5 className="mb-0">Recent Transactions</h5>
                                    <Button variant="link" size="sm">
                                        View All
                                    </Button>
                                </div>
                            </Card.Header>
                            <Card.Body>
                                <Table hover responsive>
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Product</th>
                                            <th>Type</th>
                                            <th>Quantity</th>
                                            <th>User</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transactions && transactions.length > 0 ? (
                                            transactions.map((transaction) => (
                                                <tr key={transaction.id}>
                                                    <td>{new Date(transaction.transaction_date).toLocaleDateString()}</td>
                                                    <td>{transaction.product_name || 'Unknown'}</td>
                                                    <td>
                                                        <Badge bg={transaction.transaction_type === 'IN' ? 'success' : 'danger'}>
                                                            {transaction.transaction_type}
                                                        </Badge>
                                                    </td>
                                                    <td>{transaction.quantity}</td>
                                                    <td>{transaction.username || 'System'}</td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="5" className="text-center text-muted py-4">
                                                    No recent transactions found
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </Table>
                            </Card.Body>
                        </Card>
                    </Col>

                    <Col lg={4}>
                        <Card className="shadow-sm">
                            <Card.Header className="bg-white">
                                <h5 className="mb-0">Quick Stats</h5>
                            </Card.Header>
                            <Card.Body>
                                <div className="list-group list-group-flush">
                                    <div className="list-group-item d-flex justify-content-between align-items-center border-0">
                                        <span className="text-muted">Avg Daily Sales</span>
                                        <strong>₹{Number(stats?.avgDailySales || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                                    </div>
                                    <div className="list-group-item d-flex justify-content-between align-items-center border-0">
                                        <span className="text-muted">Top Selling Product</span>
                                        <strong>{stats?.topSellingProduct || 'N/A'}</strong>
                                    </div>
                                    <div className="list-group-item d-flex justify-content-between align-items-center border-0">
                                        <span className="text-muted">Stock Turnover</span>
                                        <Badge bg="info">{Number(stats?.stockTurnover || 0).toFixed(2)}x</Badge>
                                    </div>
                                    <div className="list-group-item d-flex justify-content-between align-items-center border-0">
                                        <span className="text-muted">Inventory Accuracy</span>
                                        <Badge bg="success">{stats?.inventoryAccuracy || 0}%</Badge>
                                    </div>
                                </div>
                            </Card.Body>
                        </Card>
                    </Col>
                </Row>
            </Container>
        </>
    );
};

export default Dashboard;