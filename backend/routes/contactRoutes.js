const express = require('express');
const router = express.Router();
const { 
    submitContact, 
    getAllContacts, 
    updateContactStatus, 
    deleteContact,
    replyToContact,
    getContactStats
} = require('../controllers/contactController');
const { authenticateToken: auth } = require('../middleware/auth');

// Submit contact form (public route)
router.post('/submit', submitContact);

// Admin routes (protected)
router.get('/admin/all', auth, getAllContacts);
router.get('/admin/stats', auth, getContactStats);
router.put('/admin/:id/status', auth, updateContactStatus);
router.post('/admin/:id/reply', auth, replyToContact);
router.delete('/admin/:id', auth, deleteContact);



module.exports = router;
