
import React from 'react';
import { Card, Table } from 'react-bootstrap';

const RecentTransactions = () => {
    return (
        <Card className="shadow-sm mb-4">
            <Card.Header className="bg-white py-3">
                <h5 className="mb-0">Recent Transactions</h5>
            </Card.Header>
            <Card.Body>
                <div className="table-responsive">
                    <Table hover>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Product</th>
                                <th>Type</th>
                                <th>Quantity</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td colSpan="5" className="text-center text-muted py-3">
                                    No recent transactions
                                </td>
                            </tr>
                        </tbody>
                    </Table>
                </div>
            </Card.Body>
        </Card>
    );
};

export default RecentTransactions;
