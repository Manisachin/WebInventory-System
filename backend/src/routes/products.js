const express = require('express');
const router = express.Router();
const { auth, authorize } = require('../middleware/auth');
const {
    getProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    getLowStock,
    exportProducts,
    importProducts
} = require('../controllers/productController');

const multer = require('multer');
const path = require('path');
const upload = multer({ dest: 'uploads/' });

// All product routes require authentication
router.use(auth);

// Public routes (for authenticated users)
router.get('/', getProducts);
router.get('/low-stock', getLowStock);
router.get('/export', authorize('admin', 'staff'), exportProducts);
router.get('/:id', getProduct);

// Admin and Staff routes
router.post('/', authorize('admin', 'staff'), createProduct);
router.put('/:id', authorize('admin', 'staff'), updateProduct);
router.delete('/:id', authorize('admin', 'staff'), deleteProduct);
router.post('/import', authorize('admin', 'staff'), upload.single('file'), importProducts);

module.exports = router;