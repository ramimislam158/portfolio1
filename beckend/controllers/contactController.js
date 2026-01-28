const Contact = require('../models/contact'); 
const nodemailer = require('nodemailer');

exports.sendContactEmail = async (req, res) => {
    try {
        const { name, email, message, subject = 'General Inquiry' } = req.body;

        // Basic validation
        if (!name || !email || !message) {
            return res.status(400).json({
                success: false,
                message: 'Name, email, and message are required'
            });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address'
            });
        }

        // Message length validation
        if (message.length < 10) {
            return res.status(400).json({
                success: false,
                message: 'Message must be at least 10 characters'
            });
        }

        // Save to database
        const newContact = new Contact({
            name,
            email,
            message,
            subject,
            ipAddress: req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress,
            userAgent: req.get('User-Agent')
        });

        await newContact.save();
        console.log('✅ Contact saved to database:', newContact._id);

        // Send email notification (if configured)
        let emailSent = false;
        if (process.env.EMAIL_HOST && process.env.EMAIL_USER) {
            try {
                await sendEmailNotification(name, email, message, req.ip);
                emailSent = true;
                console.log('📧 Email notification sent');
            } catch (emailError) {
                console.error('⚠️ Email sending failed:', emailError.message);
                // Continue even if email fails
            }
        }

        res.status(201).json({
            success: true,
            message: 'Thank you! Your message has been sent successfully.',
            data: {
                id: newContact._id,
                name,
                email,
                subject,
                timestamp: newContact.createdAt,
                emailNotification: emailSent ? 'sent' : 'not_sent'
            }
        });

    } catch (error) {
        console.error('❌ Error in sendContactEmail:', error);
        
        // Specific error handling
        let statusCode = 500;
        let errorMessage = 'Failed to send message. Please try again later.';
        
        if (error.name === 'ValidationError') {
            statusCode = 400;
            errorMessage = 'Validation failed: ' + Object.values(error.errors).map(e => e.message).join(', ');
        }

        res.status(statusCode).json({
            success: false,
            message: process.env.NODE_ENV === 'production' && statusCode === 500 
                ? 'Failed to send message. Please try again later.' 
                : errorMessage
        });
    }
};

exports.getContacts = async (req, res) => {
    try {
        const { page = 1, limit = 20, unread, search } = req.query;
        
        const query = {};
        
        // Filter by read status
        if (unread === 'true') {
            query.read = false;
        }
        
        // Search functionality
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { message: { $regex: search, $options: 'i' } }
            ];
        }

        const contacts = await Contact.find(query)
            .sort({ createdAt: -1 })
            .skip((parseInt(page) - 1) * parseInt(limit))
            .limit(parseInt(limit))
            .select('-__v');

        const total = await Contact.countDocuments(query);

        res.json({
            success: true,
            data: contacts,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });

    } catch (error) {
        console.error('❌ Error in getContacts:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch contacts'
        });
    }
};

exports.markAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        const contact = await Contact.findByIdAndUpdate(
            id,
            { 
                read: true, 
                readAt: new Date()
            },
            { 
                new: true,
                runValidators: true 
            }
        );

        if (!contact) {
            return res.status(404).json({
                success: false,
                message: 'Contact not found'
            });
        }

        res.json({
            success: true,
            message: 'Contact marked as read',
            data: {
                id: contact._id,
                read: contact.read,
                readAt: contact.readAt
            }
        });

    } catch (error) {
        console.error('❌ Error in markAsRead:', error);
        
        if (error.name === 'CastError') {
            return res.status(400).json({
                success: false,
                message: 'Invalid contact ID format'
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Failed to mark contact as read'
        });
    }
};

// Helper function to send email
async function sendEmailNotification(name, email, message, ipAddress) {
    try {
        // Simple email config for testing
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD
            }
        });

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: process.env.CONTACT_EMAIL || process.env.EMAIL_USER,
            subject: `New Contact from ${name}`,
            text: `
New Contact Form Submission

Name: ${name}
Email: ${email}
Message: ${message}
IP: ${ipAddress || 'Not available'}
Time: ${new Date().toLocaleString()}
            `,
            html: `
                <h2>New Contact Form Submission</h2>
                <p><strong>Name:</strong> ${name}</p>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Message:</strong> ${message}</p>
                <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log(`✅ Email sent: ${info.messageId}`);
        return info;

    } catch (error) {
        console.error('❌ Failed to send email:', error.message);
        throw error;
    }
}

// Test endpoint
exports.testEmail = async (req, res) => {
    try {
        if (!process.env.EMAIL_USER) {
            return res.status(400).json({
                success: false,
                message: 'Email configuration not found'
            });
        }

        await sendEmailNotification(
            'Test User',
            'test@example.com',
            'This is a test message.',
            '127.0.0.1'
        );

        res.json({
            success: true,
            message: 'Test email sent successfully'
        });

    } catch (error) {
        console.error('Test email error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send test email'
        });
    }
};