require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Import routes
const teacherRoutes = require('./routes/teacherRoutes');
const studentRoutes = require('./routes/studentRoutes');
const quizRoutes = require('./routes/quizRoutes');
const contactRoutes = require('./routes/contactRoutes');

// Mount API routes
app.use('/api/teachers', teacherRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/contact', contactRoutes);

// Test endpoints
app.get('/api/test', (req, res) => {
    res.json({ message: 'Server is working!', timestamp: new Date().toISOString() });
});

app.get('/api/test-quizresult', async (req, res) => {
    try {
        const QuizResult = require('./models/QuizResult');
        const count = await QuizResult.countDocuments();
        res.json({ 
            message: 'QuizResult model is working!', 
            count: count,
            timestamp: new Date().toISOString() 
        });
    } catch (error) {
        res.status(500).json({ 
            error: 'QuizResult model error: ' + error.message,
            timestamp: new Date().toISOString() 
        });
    }
});

// Connect to MongoDB and start server
mongoose.connect('mongodb://localhost:27017/quizapp', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log("MongoDB Connected");
    
    // Test model loading
    try {
        const Quiz = require('./models/Quiz');
        const QuizResult = require('./models/QuizResult');
        const Teacher = require('./models/Teacher');
        const Student = require('./models/Student');
        const Contact = require('./models/Contact');
        console.log("All models loaded successfully");
    } catch (error) {
        console.error("Error loading models:", error);
    }

    // Serve static files from frontend directory
    app.use(express.static(path.join(__dirname, '../frontend')));

    // Page routes
    app.get('/', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/home.html'));
    });

    app.get('/home', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/home.html'));
    });

    app.get('/login', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/login.html'));
    });

    app.get('/dashboard', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/dashboard.html'));
    });

    app.get('/profile', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/profile.html'));
    });

    app.get('/contact', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/contact.html'));
    });

    app.get('/statistics', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/statistics.html'));
    });

    app.get('/create-quiz', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/create-quiz.html'));
    });

    app.get('/excel-template', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/excel-template.html'));
    });

    app.get('/teacher-dashboard', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/teacher-dashboard.html'));
    });

    app.get('/student-dashboard', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/student-dashboard.html'));
    });

    app.get('/quiz', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/quiz.html'));
    });

    app.get('/study-materials', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/study-materials.html'));
    });

    app.get('/demo-quiz', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/demo-quiz.html'));
    });

    app.get('/demo-quiz-new', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/demo-quiz-new.html'));
    });

    // Start server
    app.listen(3000, () => {
        console.log('Server started on http://localhost:3000');
        console.log('API endpoints available at /api/*');
    });

}).catch(err => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
});
