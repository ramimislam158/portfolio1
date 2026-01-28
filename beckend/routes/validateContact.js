const { body } = require('express-validator');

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

    body('message')
        .notEmpty().withMessage('Message is required')
        .trim()
        .isLength({ min: 10 }).withMessage('Message must be at least 10 characters')
        .isLength({ max: 1000 }).withMessage('Message cannot exceed 1000 characters'),

    body('subject')
        .optional()
        .trim()
        .isLength({ min: 5 }).withMessage('Subject must be at least 5 characters')
        .isLength({ max: 200 }).withMessage('Subject cannot exceed 200 characters'),
];
exports.validateContact = validateContact;
