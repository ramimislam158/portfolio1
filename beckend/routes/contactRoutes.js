const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const rateLimit = require('express-rate-limit');
const { body, param, validationResult } = require('express-validator');

// Rate limiting for contact form (more strict)
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 requests per IP
    message: {
        success: false,
        message: 'Too many contact attempts. Please try again in 15 minutes.'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true // Only count failed requests
});

// Validation middleware
const validateContact = [
    body('name')
        .notEmpty().withMessage('Name is required')
        .trim()
        .isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    
    body('email')
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Please provide a valid email')
        .normalizeEmail(),
    
    body('subject')
        .optional()
        .trim()
        .isLength({ min: 5 }).withMessage('Subject must be at least 5 characters')
        .isLength({ max: 200 }).withMessage('Subject cannot exceed 200 characters'),
    
    body('message')
        .notEmpty().withMessage('Message is required')
        .trim()
        .isLength({ min: 10 }).withMessage('Message must be at least 10 characters')
        .isLength({ max: 5000 }).withMessage('Message cannot exceed 5000 characters')
];

const validateMarkAsRead = [
    param('id')
        .notEmpty().withMessage('Contact ID is required')
        .isMongoId().withMessage('Invalid contact ID format')
];

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

// Routes
router.post('/', 
    contactLimiter, 
    validateContact, 
    handleValidationErrors, 
    contactController.sendContactEmail
);

// Add test email route (only in development)
if (process.env.NODE_ENV === 'development') {
    router.post('/test-email', contactController.testEmail);
}

// Admin routes - should be protected (add authentication middleware in future)
router.get('/contacts', contactController.getContacts);
router.patch('/contacts/:id/read', 
    validateMarkAsRead, 
    handleValidationErrors, 
    contactController.markAsRead
);

module.exports = router;