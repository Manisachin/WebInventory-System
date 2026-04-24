import React from 'react';
import { Card, Badge } from 'react-bootstrap';

const StatCard = ({ title, value, icon, color, change, description }) => {
    const getChangeColor = (change) => {
        if (!change) return 'secondary';
        return change.startsWith('+') ? 'success' : 'danger';
    };

    return (
        <Card className="stat-card border-0 shadow-sm h-100">
            <Card.Body>
                <div className="d-flex justify-content-between align-items-start">
                    <div>
                        <h6 className="text-muted text-uppercase mb-2">{title}</h6>
                        <h2 className="mb-0">{value}</h2>
                        {change && (
                            <div className="mt-2">
                                <Badge bg={getChangeColor(change)} className="me-1">
                                    {change}
                                </Badge>
                                <small className="text-muted">{description}</small>
                            </div>
                        )}
                    </div>
                    <div className={`icon-wrapper bg-${color}-subtle rounded-circle p-3`}>
                        <div className={`text-${color}`}>
                            {icon}
                        </div>
                    </div>
                </div>
            </Card.Body>
        </Card>
    );
};

export default StatCard;