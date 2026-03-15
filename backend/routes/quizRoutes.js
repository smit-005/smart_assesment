const express = require('express');
const router = express.Router();
const multer = require('multer');
const { 
    createQuiz, 
    createQuizManual,
    createQuizAutoGenerate,
    createQuizAutoUpload,
    createQuizFromExcel,
    validateExcelFileUpload,
    uploadImage,
    startQuiz, 
    joinQuiz, 
    getTeacherQuizzes,
    submitQuiz,
    getQuizResults,
    getStudentQuizHistory,
    getQuizByCode,
    downloadQuizAnswers,
    downloadQuizAnalyticsReport,
    exportQuizToExcel,
    getQuizAnalytics
} = require('../controllers/quizController');
const { authenticateTeacher, authenticateStudent } = require('../middleware/auth');

// Configure multer for file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        // Allow Excel files only for auto upload
        if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
            file.mimetype === 'application/vnd.ms-excel' ||
            file.originalname.endsWith('.xlsx') ||
            file.originalname.endsWith('.xls')) {
            cb(null, true);
        } else {
            cb(new Error('Only Excel (.xlsx, .xls) files are allowed'), false);
        }
    }
});

// Configure multer for image uploads
const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 2 * 1024 * 1024, // 2MB limit for images
    },
    fileFilter: (req, file, cb) => {
        // Allow image files
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    }
});

// Teacher routes (require teacher authentication)
router.post('/create', authenticateTeacher, createQuiz);
router.post('/manual', authenticateTeacher, createQuizManual);
router.post('/auto/generate', authenticateTeacher, createQuizAutoGenerate);
router.post('/auto/upload', authenticateTeacher, upload.single('file'), createQuizAutoUpload);
router.post('/create-from-excel', authenticateTeacher, upload.single('excelFile'), createQuizFromExcel);
router.post('/validate-excel', authenticateTeacher, upload.single('excelFile'), validateExcelFileUpload);
router.post('/upload-image', authenticateTeacher, imageUpload.single('image'), uploadImage);
router.post('/start/:quizId', authenticateTeacher, startQuiz);
router.get('/teacher', authenticateTeacher, getTeacherQuizzes);
router.get('/results/:quizId', authenticateTeacher, getQuizResults);
router.get('/:quizId/answers-pdf', authenticateTeacher, downloadQuizAnswers);
router.get('/:quizId/analytics-report', authenticateTeacher, downloadQuizAnalyticsReport);
router.get('/:quizId/export-excel', authenticateTeacher, exportQuizToExcel);
router.get('/analytics', authenticateTeacher, getQuizAnalytics);
// router.get('/:quizId/results', authenticateTeacher, getQuizResults);

// Student routes (require student authentication)
router.post('/join', authenticateStudent, joinQuiz);
router.post('/submit', authenticateStudent, submitQuiz);
router.get('/history', authenticateStudent, getStudentQuizHistory);
router.get('/:code', getQuizByCode);

// Error handling middleware for multer
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ message: 'File size too large. Maximum size is 5MB.' });
        }
        return res.status(400).json({ message: error.message });
    }
    if (error.message.includes('Only Excel') || error.message.includes('PDF')) {
        return res.status(400).json({ message: error.message });
    }
    next(error);
});

module.exports = router;
