const mongoose = require('mongoose');

const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['teacher', 'student'],
        required: true
    },
    subject: {
        type: String,
        required: true
    },
    message: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'replied', 'resolved'],
        default: 'pending'
    },
    // Email tracking fields
    emailSent: {
        type: Boolean,
        default: false
    },
    autoReplySent: {
        type: Boolean,
        default: false
    },
    adminReply: {
        type: String,
        default: null
    },
    adminReplyDate: {
        type: Date,
        default: null
    },
    emailError: {
        type: String,
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('Contact', contactSchema);
