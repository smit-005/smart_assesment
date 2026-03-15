const express = require('express');
const router = express.Router();
const { registerStudent, loginStudent, getStudentProfile, updateStudentProfile, changeStudentPassword } = require('../controllers/studentController');
const { authenticateToken: auth } = require('../middleware/auth');

// Student registration
router.post('/register', registerStudent);

// Student login
router.post('/login', loginStudent);

// Get student profile (protected route)
router.get('/profile', auth, getStudentProfile);

// Update student profile (protected route)
router.put('/profile', auth, updateStudentProfile);

// Change student password (protected route)
router.put('/change-password', auth, changeStudentPassword);

module.exports = router;
