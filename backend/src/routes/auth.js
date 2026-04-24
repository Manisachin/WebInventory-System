const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const { auth } = require('../middleware/auth');
const {
    register,
    login,
    getMe,
    logout
} = require('../controllers/authController');

// Validation middleware
const registerValidation = [
    check('username', 'Username is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password must be at least 6 characters').isLength({ min: 6 }),
    check('full_name', 'Full name is required').not().isEmpty()
];

const loginValidation = [
    check('username', 'Username is required').exists(),
    check('password', 'Password is required').exists()
];

// Routes
router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.get('/me', auth, getMe);
router.post('/logout', auth, logout);

module.exports = router;