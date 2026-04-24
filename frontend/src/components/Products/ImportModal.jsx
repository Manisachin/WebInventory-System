import React, { useState, useRef } from 'react';
import { Modal, Button, Form, Alert, ProgressBar } from 'react-bootstrap';
import { FaUpload, FaDownload, FaInfoCircle } from 'react-icons/fa';
import { productAPI } from '../../services/api';
import { toast } from 'react-toastify';

const ImportModal = ({ show, onHide, onSuccess }) => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            const ext = selectedFile.name.split('.').pop().toLowerCase();
            if (['csv', 'xlsx', 'xls'].includes(ext)) {
                setFile(selectedFile);
            } else {
                toast.error('Please select a CSV or Excel file');
                e.target.value = null;
            }
        }
    };

    const handleUpload = async () => {
        if (!file) return;

        setUploading(true);
        setProgress(30);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await productAPI.importProducts(formData);
            setProgress(100);

            if (response.success) {
                toast.success(response.message || 'Import successful');
                onSuccess();
                onHide();
            } else {
                toast.error(response.message || 'Import failed');
            }
        } catch (error) {
            console.error('Import error:', error);
            toast.error(error.response?.data?.message || 'Error uploading file');
        } finally {
            setUploading(false);
            setProgress(0);
        }
    };

    const downloadTemplate = () => {
        // Simple template logic - could be actual file download
        toast.info('Template download starting...');
        // For now, just a placeholder for the idea
    };

    return (
        <Modal show={show} onHide={onHide} centered backdrop="static">
            <Modal.Header closeButton>
                <Modal.Title>Import Products</Modal.Title>
            </Modal.Header>
            <Modal.Body>
                <div className="mb-4">
                    <p className="text-muted small">
                        Upload a CSV or Excel file to bulk add/update products.
                        Products with existing SKUs will be updated.
                    </p>
                    <Alert variant="info" className="small d-flex align-items-center">
                        <FaInfoCircle className="me-2" />
                        File should include: SKU, Name, Description, Category, Price, Stock, Reorder Level, Supplier.
                    </Alert>
                </div>

                <Form.Group className="mb-3">
                    <Form.Label>Select File</Form.Label>
                    <div className="d-flex gap-2">
                        <Form.Control
                            type="file"
                            accept=".csv, .xlsx, .xls"
                            onChange={handleFileChange}
                            ref={fileInputRef}
                            disabled={uploading}
                        />
                    </div>
                </Form.Group>

                {uploading && (
                    <div className="mb-3">
                        <ProgressBar now={progress} label={`${progress}%`} animated />
                        <div className="text-center mt-1 small text-muted">Uploading and processing...</div>
                    </div>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button variant="outline-secondary" onClick={downloadTemplate} disabled={uploading}>
                    <FaDownload className="me-2" />
                    Template
                </Button>
                <div className="flex-grow-1"></div>
                <Button variant="secondary" onClick={onHide} disabled={uploading}>
                    Cancel
                </Button>
                <Button
                    variant="primary"
                    onClick={handleUpload}
                    disabled={!file || uploading}
                >
                    <FaUpload className="me-2" />
                    {uploading ? 'Importing...' : 'Start Import'}
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default ImportModal;
