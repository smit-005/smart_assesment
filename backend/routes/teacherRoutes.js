const express = require('express');
const router = express.Router();
const { registerTeacher, loginTeacher, getTeacherProfile, updateTeacherProfile, changeTeacherPassword, getTeacherStatistics, getStudentProgress } = require('../controllers/teacherController');
const { authenticateToken: auth } = require('../middleware/auth');

// Teacher registration
router.post('/register', registerTeacher);

// Teacher login
router.post('/login', loginTeacher);

// Get teacher profile (protected route)
router.get('/profile', auth, getTeacherProfile);

// Update teacher profile (protected route)
router.put('/profile', auth, updateTeacherProfile);

// Change teacher password (protected route)
router.put('/change-password', auth, changeTeacherPassword);

// Statistics routes (protected)
router.get('/statistics', auth, getTeacherStatistics);
router.get('/statistics/student/:studentId', auth, getStudentProgress);
router.get('/analytics', auth, require('../controllers/quizController').getQuizAnalytics);

module.exports = router;
