const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        minlength: [2, 'Name must be at least 2 characters'],
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        trim: true,
        lowercase: true,
        // Updated and better email regex
        match: [
            /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
            'Please provide a valid email address'
        ]
    },
    subject: {
        type: String,
        required: [true, 'Subject is required'],
        trim: true,
        minlength: [5, 'Subject must be at least 5 characters'],
        maxlength: [200, 'Subject cannot exceed 200 characters'],
        default: 'General Inquiry' // Default value যোগ করা
    },
    message: {
        type: String,
        required: [true, 'Message is required'],
        trim: true,
        minlength: [10, 'Message must be at least 10 characters'],
        maxlength: [5000, 'Message cannot exceed 5000 characters']
    },
    ipAddress: {
        type: String,
        required: true
    },
    userAgent: {
        type: String,
        default: 'Not available' // Required না করে default করা ভালো
    },
    read: {
        type: Boolean,
        default: false
    },
    replied: {
        type: Boolean,
        default: false
    },
    replyMessage: {
        type: String,
        maxlength: [5000, 'Reply message cannot exceed 5000 characters']
    },
    repliedAt: {
        type: Date
    },
    // নতুন fields যোগ করা
    status: {
        type: String,
        enum: ['new', 'read', 'replied', 'archived'],
        default: 'new'
    },
    category: {
        type: String,
        enum: ['general', 'project', 'job', 'collaboration', 'other'],
        default: 'general'
    },
    // For analytics
    browser: String,
    os: String,
    device: String,
    country: String,
    // Track if automated/bot
    isBot: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Better indexes for common queries
contactSchema.index({ email: 1, createdAt: -1 });
contactSchema.index({ read: 1, createdAt: -1 });
contactSchema.index({ status: 1, createdAt: -1 });
contactSchema.index({ category: 1, createdAt: -1 });
contactSchema.index({ createdAt: -1 });
contactSchema.index({ 'createdAt': 1 }); // For sorting ascending
contactSchema.index({ replied: 1, read: 1 });

// Improved pre-save middleware with better sanitization
contactSchema.pre('save', function(next) {
    if (this.isModified('name') || this.isNew) {
        // Basic XSS prevention - remove dangerous tags
        this.name = this.name.replace(/<[^>]*>?/gm, '');
    }
    
    if (this.isModified('subject') || this.isNew) {
        this.subject = this.subject.replace(/<[^>]*>?/gm, '');
    }
    
    if (this.isModified('message') || this.isNew) {
        // Allow basic formatting but remove dangerous tags
        this.message = this.message.replace(/<(script|iframe|object|embed|form)[^>]*>.*?<\/\1>/gmi, '');
    }
    
    // Auto-detect category based on subject/message
    if (this.isNew && !this.category) {
        const subjectLower = this.subject.toLowerCase();
        const messageLower = this.message.toLowerCase();
        
        if (subjectLower.includes('job') || messageLower.includes('hire') || messageLower.includes('employment')) {
            this.category = 'job';
        } else if (subjectLower.includes('project') || messageLower.includes('collaborate') || messageLower.includes('partnership')) {
            this.category = 'collaboration';
        } else if (subjectLower.includes('work') || messageLower.includes('project')) {
            this.category = 'project';
        }
    }
    
    // Auto-detect possible bot submissions
    if (this.isNew) {
        const messageLength = this.message.length;
        const hasLinks = /(http|https|www\.|\.com|\.net)/i.test(this.message);
        const hasManyKeywords = (this.message.match(/\b(offer|discount|promotion|buy|click|visit)\b/gi) || []).length > 3;
        
        this.isBot = (hasLinks && messageLength < 50) || hasManyKeywords;
    }
    
    next();
});

// Virtual for formatted date
contactSchema.virtual('formattedDate').get(function() {
    return this.createdAt.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
});

// Virtual for time ago
contactSchema.virtual('timeAgo').get(function() {
    const now = new Date();
    const seconds = Math.floor((now - this.createdAt) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + ' years ago';
    
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + ' months ago';
    
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + ' days ago';
    
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + ' hours ago';
    
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + ' minutes ago';
    
    return 'just now';
});

// Virtual for excerpt (first 100 chars of message)
contactSchema.virtual('excerpt').get(function() {
    return this.message.length > 100 
        ? this.message.substring(0, 100) + '...' 
        : this.message;
});

// Instance method to mark as read
contactSchema.methods.markAsRead = function() {
    this.read = true;
    this.status = this.replied ? 'replied' : 'read';
    return this.save();
};

// Instance method to reply
contactSchema.methods.sendReply = function(replyMessage) {
    this.replied = true;
    this.replyMessage = replyMessage;
    this.repliedAt = new Date();
    this.status = 'replied';
    return this.save();
};

// Static method to get stats
contactSchema.statics.getStats = async function() {
    const stats = await this.aggregate([
        {
            $group: {
                _id: null,
                total: { $sum: 1 },
                unread: { $sum: { $cond: [{ $eq: ['$read', false] }, 1, 0] } },
                replied: { $sum: { $cond: [{ $eq: ['$replied', true] }, 1, 0] } },
                byCategory: { $push: '$category' }
            }
        }
    ]);
    
    if (stats.length === 0) {
        return { total: 0, unread: 0, replied: 0, byCategory: {} };
    }
    
    // Count by category
    const categoryCount = {};
    stats[0].byCategory.forEach(category => {
        categoryCount[category] = (categoryCount[category] || 0) + 1;
    });
    
    return {
        total: stats[0].total,
        unread: stats[0].unread,
        replied: stats[0].replied,
        byCategory: categoryCount
    };
};

// Static method to get recent contacts
contactSchema.statics.getRecent = function(limit = 10) {
    return this.find({})
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('name email subject excerpt status createdAt')
        .lean();
};

// Query helper for filtering by date range
contactSchema.query.byDateRange = function(startDate, endDate) {
    const query = {};
    if (startDate) query.createdAt = { $gte: new Date(startDate) };
    if (endDate) {
        query.createdAt = query.createdAt || {};
        query.createdAt.$lte = new Date(endDate);
    }
    return this.find(query);
};

// Query helper for unread messages
contactSchema.query.unread = function() {
    return this.where({ read: false });
};

// Query helper for replied messages
contactSchema.query.replied = function() {
    return this.where({ replied: true });
};

// Pre-remove middleware (if you want to keep logs)
contactSchema.pre('remove', async function(next) {
    // You can log deletion or archive instead of deleting
    console.log(`Contact ${this._id} is being removed`);
    next();
});

const Contact = mongoose.model('Contact', contactSchema);

module.exports = Contact;