import React, { useState } from 'react';
import { Container, Row, Col, Card, Button, Form, Table, Spinner, Badge } from 'react-bootstrap';
import { FaFileExcel, FaFilePdf, FaPrint, FaFilter, FaChartLine, FaBox, FaExchangeAlt, FaHistory } from 'react-icons/fa';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { reportAPI } from '../../services/api';
import { toast } from 'react-toastify';
import LoadingSpinner from '../../components/Common/LoadingSpinner';
import { Helmet } from 'react-helmet-async';

const Reports = () => {
    const [reportType, setReportType] = useState('stock');
    const [filters, setFilters] = useState({
        start_date: '',
        end_date: '',
        category_id: '',
        stock_status: ''
    });

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82ca9d', '#ffc658'];

    // Fetch Stock Report
    const { data: stockReport, isLoading: isStockLoading, refetch: refetchStock } = useQuery({
        queryKey: ['report-stock', filters],
        queryFn: () => reportAPI.generateStockReport({
            category_id: filters.category_id,
            stock_status: filters.stock_status
        }),
        enabled: reportType === 'stock',
    });

    // Fetch Sales Report
    const { data: salesReport, isLoading: isSalesLoading, refetch: refetchSales } = useQuery({
        queryKey: ['report-sales', filters],
        queryFn: () => reportAPI.generateSalesReport({
            start_date: filters.start_date,
            end_date: filters.end_date,
            group_by: 'daily'
        }),
        enabled: reportType === 'sales',
    });

    // Fetch Transaction Report
    const { data: transactionReport, isLoading: isTxLoading, refetch: refetchTx } = useQuery({
        queryKey: ['report-transactions', filters],
        queryFn: () => reportAPI.generateTransactionReport({
            start_date: filters.start_date,
            end_date: filters.end_date,
            type: filters.stock_status // Reuse stock_status for type in tx report
        }),
        enabled: reportType === 'transactions',
    });

    const handleGenerate = () => {
        if (reportType === 'stock') refetchStock();
        if (reportType === 'sales') refetchSales();
        if (reportType === 'transactions') refetchTx();
        toast.info('Report data refreshed');
    };

    const handleExport = async (format) => {
        try {
            toast.info(`Generating ${format.toUpperCase()} report...`);
            let blob;
            const params = { ...filters, format };

            if (reportType === 'stock') {
                blob = await reportAPI.generateStockReport(params);
            } else if (reportType === 'transactions') {
                blob = await reportAPI.generateTransactionReport(params);
            } else {
                toast.warning('Export for this report type is currently JSON only');
                return;
            }

            if (format === 'excel') {
                const url = window.URL.createObjectURL(new Blob([blob]));
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute('download', `${reportType}_report_${new Date().toISOString().split('T')[0]}.xlsx`);
                document.body.appendChild(link);
                link.click();
                link.remove();
                toast.success('Report exported successfully');
            }
        } catch (error) {
            console.error('Export error:', error);
            toast.error('Failed to export report');
        }
    };

    const renderStockTable = () => (
        <Table hover responsive className="mb-0">
            <thead className="table-light">
                <tr>
                    <th>SKU</th>
                    <th>Product Name</th>
                    <th>Category</th>
                    <th>Current Stock</th>
                    <th>Reorder Level</th>
                    <th>Status</th>
                    <th>Value (₹)</th>
                </tr>
            </thead>
            <tbody>
                {stockReport?.products?.map((p) => (
                    <tr key={p.id}>
                        <td><code>{p.sku}</code></td>
                        <td>{p.name}</td>
                        <td>{p.category}</td>
                        <td>{p.current_stock}</td>
                        <td>{p.reorder_level}</td>
                        <td>
                            <Badge bg={p.status === 'Normal' ? 'success' : (p.status === 'Low Stock' ? 'warning' : 'danger')}>
                                {p.status}
                            </Badge>
                        </td>
                        <td>₹{Number(p.stock_value).toLocaleString()}</td>
                    </tr>
                ))}
            </tbody>
        </Table>
    );

    const renderSalesTable = () => (
        <Table hover responsive className="mb-0">
            <thead className="table-light">
                <tr>
                    <th>Period</th>
                    <th>Transactions</th>
                    <th>Quantity Sold</th>
                    <th>Revenue (₹)</th>
                    <th>Avg Price (₹)</th>
                </tr>
            </thead>
            <tbody>
                {salesReport?.sales?.map((s, idx) => (
                    <tr key={idx}>
                        <td>{s.period_label}</td>
                        <td>{s.total_transactions}</td>
                        <td>{s.total_quantity}</td>
                        <td>₹{Number(s.total_sales).toLocaleString()}</td>
                        <td>₹{Number(s.avg_price).toLocaleString()}</td>
                    </tr>
                ))}
            </tbody>
        </Table>
    );

    const renderTransactionTable = () => (
        <Table hover responsive className="mb-0">
            <thead className="table-light">
                <tr>
                    <th>Date</th>
                    <th>Product</th>
                    <th>Type</th>
                    <th>Quantity</th>
                    <th>Value (₹)</th>
                    <th>Reference</th>
                    <th>User</th>
                </tr>
            </thead>
            <tbody>
                {transactionReport?.transactions?.map((t) => (
                    <tr key={t.id}>
                        <td>{new Date(t.transaction_date).toLocaleDateString()}</td>
                        <td>{t.product_name}</td>
                        <td>
                            <Badge bg={t.transaction_type === 'IN' ? 'success' : 'danger'}>
                                {t.transaction_type}
                            </Badge>
                        </td>
                        <td>{t.quantity}</td>
                        <td>₹{Number(t.total_value).toLocaleString()}</td>
                        <td><code>{t.reference_no}</code></td>
                        <td>{t.performed_by}</td>
                    </tr>
                ))}
            </tbody>
        </Table>
    );

    const isLoading = isStockLoading || isSalesLoading || isTxLoading;

    return (
        <Container fluid className="py-4">
            <Helmet>
                <title>Reports & Analytics | Inventory Management</title>
            </Helmet>
            <Row className="mb-4 align-items-center">
                <Col>
                    <h1 className="h2 mb-0">
                        <FaChartLine className="me-2 text-primary" />
                        Reports & Analytics
                    </h1>
                    <p className="text-muted mb-0">Real-time inventory insights and exports</p>
                </Col>
                <Col xs="auto">
                    <div className="d-flex gap-2">
                        <Button variant="outline-success" onClick={() => handleExport('excel')}>
                            <FaFileExcel className="me-2" />
                            Excel
                        </Button>
                        <Button variant="outline-secondary" onClick={() => window.print()}>
                            <FaPrint className="me-2" />
                            Print
                        </Button>
                    </div>
                </Col>
            </Row>

            {/* Report Controls */}
            <Card className="mb-4 shadow-sm">
                <Card.Body>
                    <Row className="g-3">
                        <Col md={3}>
                            <Form.Group>
                                <Form.Label>Report Type</Form.Label>
                                <Form.Select
                                    value={reportType}
                                    onChange={(e) => setReportType(e.target.value)}
                                >
                                    <option value="stock">Stock Report</option>
                                    <option value="sales">Sales (Revenue) Report</option>
                                    <option value="transactions">Transaction History</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        {reportType !== 'stock' && (
                            <>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label>Start Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={filters.start_date}
                                            onChange={(e) => setFilters({ ...filters, start_date: e.target.value })}
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={2}>
                                    <Form.Group>
                                        <Form.Label>End Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={filters.end_date}
                                            onChange={(e) => setFilters({ ...filters, end_date: e.target.value })}
                                        />
                                    </Form.Group>
                                </Col>
                            </>
                        )}
                        <Col md={3}>
                            <Form.Group>
                                <Form.Label>{reportType === 'transactions' ? 'Type' : 'Stock Status'}</Form.Label>
                                <Form.Select
                                    value={filters.stock_status}
                                    onChange={(e) => setFilters({ ...filters, stock_status: e.target.value })}
                                >
                                    <option value="">All</option>
                                    {reportType === 'transactions' ? (
                                        <>
                                            <option value="IN">Stock In</option>
                                            <option value="OUT">Stock Out</option>
                                        </>
                                    ) : (
                                        <>
                                            <option value="normal">Normal</option>
                                            <option value="low">Low Stock</option>
                                            <option value="out">Out of Stock</option>
                                        </>
                                    )}
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={2} className="d-flex align-items-end">
                            <Button variant="primary" className="w-100" onClick={handleGenerate} disabled={isLoading}>
                                {isLoading ? <Spinner size="sm" /> : <FaFilter className="me-2" />}
                                Generate
                            </Button>
                        </Col>
                    </Row>
                </Card.Body>
            </Card>

            {/* Visualizations */}
            <Row className="g-4 mb-4">
                <Col lg={6}>
                    <Card className="shadow-sm h-100">
                        <Card.Header className="bg-white">
                            <h5 className="mb-0">
                                {reportType === 'stock' ? 'Stock Distribution' :
                                    reportType === 'sales' ? 'Revenue Trend' : 'Transaction Trends'}
                            </h5>
                        </Card.Header>
                        <Card.Body>
                            <div style={{ height: '300px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    {reportType === 'stock' ? (
                                        <PieChart>
                                            <Pie
                                                data={stockReport?.products?.slice(0, 10).map(p => ({ name: p.name, value: p.current_stock })) || []}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={100}
                                                paddingAngle={5}
                                                dataKey="value"
                                            >
                                                {stockReport?.products?.slice(0, 10).map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                            <Legend />
                                        </PieChart>
                                    ) : reportType === 'sales' ? (
                                        <LineChart data={[...(salesReport?.sales || [])].reverse()}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="period_label" />
                                            <YAxis />
                                            <Tooltip />
                                            <Legend />
                                            <Line type="monotone" dataKey="total_sales" name="Revenue (₹)" stroke="#8884d8" strokeWidth={2} />
                                        </LineChart>
                                    ) : (
                                        <BarChart data={transactionReport?.transactions?.slice(0, 10).reverse()}>
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="product_name" hide />
                                            <YAxis />
                                            <Tooltip />
                                            <Bar dataKey="quantity" fill="#82ca9d" name="Units Moved" />
                                        </BarChart>
                                    )}
                                </ResponsiveContainer>
                            </div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col lg={6}>
                    <Card className="shadow-sm h-100">
                        <Card.Header className="bg-white">
                            <h5 className="mb-0">Key Metrics Summary</h5>
                        </Card.Header>
                        <Card.Body className="d-flex align-items-center justify-content-center">
                            {isLoading ? <Spinner animation="grow" /> : (
                                <Row className="w-100 text-center g-4">
                                    {reportType === 'stock' && (
                                        <>
                                            <Col md={6}>
                                                <div className="p-3 bg-light rounded shadow-sm">
                                                    <h3 className="text-primary">₹{Number(stockReport?.summary?.total_stock_value || 0).toLocaleString()}</h3>
                                                    <p className="mb-0 text-muted">Total Stock Value</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="p-3 bg-light rounded shadow-sm">
                                                    <h3 className="text-warning">{stockReport?.summary?.low_stock_count || 0}</h3>
                                                    <p className="mb-0 text-muted">Low Stock Items</p>
                                                </div>
                                            </Col>
                                        </>
                                    )}
                                    {reportType === 'sales' && (
                                        <>
                                            <Col md={6}>
                                                <div className="p-3 bg-light rounded shadow-sm">
                                                    <h3 className="text-success">₹{Number(salesReport?.summary?.total_sales || 0).toLocaleString()}</h3>
                                                    <p className="mb-0 text-muted">Total Revenue</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="p-3 bg-light rounded shadow-sm">
                                                    <h3 className="text-info">{salesReport?.summary?.total_quantity_sold || 0}</h3>
                                                    <p className="mb-0 text-muted">Total Units Sold</p>
                                                </div>
                                            </Col>
                                        </>
                                    )}
                                    {reportType === 'transactions' && (
                                        <>
                                            <Col md={6}>
                                                <div className="p-3 bg-light rounded shadow-sm">
                                                    <h3 className="text-primary">{transactionReport?.summary?.total_transactions || 0}</h3>
                                                    <p className="mb-0 text-muted">Total Transactions</p>
                                                </div>
                                            </Col>
                                            <Col md={6}>
                                                <div className="p-3 bg-light rounded shadow-sm">
                                                    <h3 className="text-info">₹{Number(transactionReport?.summary?.total_value || 0).toLocaleString()}</h3>
                                                    <p className="mb-0 text-muted">Total Flow Value</p>
                                                </div>
                                            </Col>
                                        </>
                                    )}
                                </Row>
                            )}
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Report Table */}
            <Card className="shadow-sm">
                <Card.Header className="bg-white">
                    <h5 className="mb-0">Detailed Report Table</h5>
                </Card.Header>
                <Card.Body className="p-0">
                    {isLoading ? (
                        <div className="text-center py-5"><Spinner animation="border" /></div>
                    ) : (
                        <>
                            {reportType === 'stock' && renderStockTable()}
                            {reportType === 'sales' && renderSalesTable()}
                            {reportType === 'transactions' && renderTransactionTable()}
                        </>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
};

export default Reports;
