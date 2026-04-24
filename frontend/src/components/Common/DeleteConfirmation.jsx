import React from 'react';
import { Modal, Button, Alert, Spinner } from 'react-bootstrap';
import { FaExclamationTriangle, FaTrash, FaTimes } from 'react-icons/fa';

const DeleteConfirmation = ({
    show,
    onHide,
    onConfirm,
    title = 'Confirm Delete',
    message = 'Are you sure you want to delete this item?',
    itemName,
    isLoading = false,
    type = 'delete'
}) => {
    const getIcon = () => {
        switch (type) {
            case 'warning':
                return <FaExclamationTriangle className="text-warning" size={24} />;
            case 'danger':
                return <FaExclamationTriangle className="text-danger" size={24} />;
            default:
                return <FaTrash className="text-danger" size={24} />;
        }
    };

    const getVariant = () => {
        switch (type) {
            case 'warning':
                return 'warning';
            case 'danger':
                return 'danger';
            default:
                return 'danger';
        }
    };

    return (
        <Modal show={show} onHide={onHide} centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title className="d-flex align-items-center">
                    {getIcon()}
                    <span className="ms-2">{title}</span>
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <Alert variant={getVariant()} className="mb-0">
                    <p className="mb-0">{message}</p>
                    {itemName && (
                        <p className="fw-bold mt-2 mb-0">"{itemName}"</p>
                    )}
                    <p className="text-danger mt-2 mb-0">
                        <small>This action cannot be undone.</small>
                    </p>
                </Alert>
            </Modal.Body>
            <Modal.Footer>
                <Button variant="secondary" onClick={onHide} disabled={isLoading}>
                    <FaTimes className="me-2" />
                    Cancel
                </Button>
                <Button
                    variant={getVariant()}
                    onClick={onConfirm}
                    disabled={isLoading}
                >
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
                            Deleting...
                        </>
                    ) : (
                        <>
                            <FaTrash className="me-2" />
                            Delete
                        </>
                    )}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default DeleteConfirmation;