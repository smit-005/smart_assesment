const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'quiz-app-secret-key-2024';

// Teacher registration
const registerTeacher = async (req, res) => {
    try {
        const {
            username,
            firstName,
            lastName,
            email,
            phone,
            school,
            experience,
            password
        } = req.body;

        // Check if email or username already exists
        const existing = await Teacher.findOne({ $or: [{ email }, { username }] });
        if (existing) {
            return res.status(400).json({ message: "Username or email already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newTeacher = new Teacher({
            username,
            firstName,
            lastName,
            email,
            phone,
            school,
            experience,
            password: hashedPassword
        });

        await newTeacher.save();
        res.status(201).json({ message: "Teacher registered successfully" });

    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Teacher login
const loginTeacher = async (req, res) => {
    try {
        const { username, password } = req.body;

        // Check if teacher exists
        const teacher = await Teacher.findOne({ username });
        if (!teacher) {
            return res.status(404).json({ message: "Username not found" });
        }

        // Compare password
        const isMatch = await bcrypt.compare(password, teacher.password);
        if (!isMatch) {
            return res.status(401).json({ message: "Incorrect password" });
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                id: teacher._id, 
                username: teacher.username, 
                firstName: teacher.firstName,
                lastName: teacher.lastName,
                email: teacher.email,
                phone: teacher.phone,
                school: teacher.school,
                experience: teacher.experience,
                role: 'teacher' 
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        // Login success
        res.status(200).json({
            message: "Login successful",
            token,
            teacherId: teacher._id,
            firstName: teacher.firstName,
            lastName: teacher.lastName
        });

    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Get teacher profile
const getTeacherProfile = async (req, res) => {
    try {
        const teacher = await Teacher.findById(req.user.id).select('-password');
        if (!teacher) {
            return res.status(404).json({ message: "Teacher not found" });
        }
        res.json(teacher);
    } catch (error) {
        console.error("Get profile error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Update teacher profile
const updateTeacherProfile = async (req, res) => {
    try {
        const { username, email, firstName, lastName, phone, school, experience } = req.body;
        
        // Check if username or email already exists for other teachers
        const existingTeacher = await Teacher.findOne({
            $or: [{ email }, { username }],
            _id: { $ne: req.user.id }
        });
        
        if (existingTeacher) {
            return res.status(400).json({ 
                message: "Username or email already exists" 
            });
        }

        const updatedTeacher = await Teacher.findByIdAndUpdate(
            req.user.id,
            {
                username,
                email,
                firstName,
                lastName,
                phone,
                school,
                experience
            },
            { new: true, runValidators: true }
        ).select('-password');

        res.json(updatedTeacher);
    } catch (error) {
        console.error("Update profile error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Change teacher password
const changeTeacherPassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        const teacher = await Teacher.findById(req.user.id);
        if (!teacher) {
            return res.status(404).json({ message: "Teacher not found" });
        }

        // Verify current password
        const isMatch = await bcrypt.compare(currentPassword, teacher.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Current password is incorrect" });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        
        // Update password
        teacher.password = hashedPassword;
        await teacher.save();

        res.json({ message: "Password changed successfully" });
    } catch (error) {
        console.error("Change password error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Get teacher statistics
const getTeacherStatistics = async (req, res) => {
    try {
        console.log('Statistics endpoint called');
        const teacherId = req.user.id;
        console.log('Getting statistics for teacher:', teacherId);
        
        if (!teacherId) {
            console.error('No teacher ID found in request');
            return res.status(400).json({ message: 'Teacher ID required' });
        }

        // Get all quizzes created by this teacher
        console.log('Searching for quizzes with teacherId:', teacherId, 'Type:', typeof teacherId);
        const quizzes = await Quiz.find({ createdBy: teacherId });
        console.log('Found quizzes for teacher:', quizzes.length);
        const quizIds = quizzes.map(quiz => quiz._id);
        console.log('Quiz IDs:', quizIds);

        // Get total students
        const totalStudents = await Student.countDocuments();
        console.log('Total students in database:', totalStudents);

        // Get quiz results for this teacher's quizzes
        let quizResults = [];
        if (quizIds.length > 0) {
            quizResults = await QuizResult.find({ 
                quiz: { $in: quizIds } 
            }).populate('student', 'username fullName email');
            console.log('Found quiz results:', quizResults.length);
        } else {
            console.log('No quizzes found for teacher, no quiz results to fetch');
        }

        // Calculate statistics
        const totalQuizzes = quizzes.length;
        const totalAttempts = quizResults.length;
        const averageScore = totalAttempts > 0 
            ? quizResults.reduce((sum, result) => sum + result.percentage, 0) / totalAttempts 
            : 0;

        // Get recent activity (last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        
        const recentAttempts = quizResults.filter(result => 
            result.student && new Date(result.createdAt) >= sevenDaysAgo
        );

        // Get top performing students
        const studentPerformance = {};
        quizResults.forEach(result => {
            if (!result.student) {
                console.warn('Quiz result without student:', result._id);
                return; // Skip results without student data
            }
            
            const studentId = result.student._id.toString();
            if (!studentPerformance[studentId]) {
                studentPerformance[studentId] = {
                    student: result.student,
                    totalAttempts: 0,
                    totalScore: 0,
                    averageScore: 0
                };
            }
            studentPerformance[studentId].totalAttempts++;
            studentPerformance[studentId].totalScore += result.percentage || 0;
        });

        // Calculate average scores for each student
        Object.values(studentPerformance).forEach(performance => {
            performance.averageScore = performance.totalScore / performance.totalAttempts;
        });

        // Sort students by average score (top 10)
        const topStudents = Object.values(studentPerformance)
            .sort((a, b) => b.averageScore - a.averageScore)
            .slice(0, 10);

        // Get quiz-wise statistics
        const quizStats = await Promise.all(quizzes.map(async (quiz) => {
            const quizResultsForQuiz = quizResults.filter(result => 
                result.quiz.toString() === quiz._id.toString()
            );
            
            const attempts = quizResultsForQuiz.length;
            const avgScore = attempts > 0 
                ? quizResultsForQuiz.reduce((sum, result) => sum + result.percentage, 0) / attempts 
                : 0;

            return {
                quizId: quiz._id,
                quizTitle: quiz.title,
                attempts,
                averageScore: avgScore,
                totalQuestions: quiz.questions.length,
                duration: quiz.duration,
                createdAt: quiz.createdAt,
                isActive: quiz.isActive
            };
        }));

        // Calculate additional statistics
        const highestScore = quizResults.length > 0 
            ? Math.max(...quizResults.map(result => result.percentage))
            : 0;

        const statistics = {
            overview: {
                totalStudents,
                totalQuizzes,
                totalAttempts,
                averageScore: Math.round(averageScore * 100) / 100,
                highestScore: Math.round(highestScore * 100) / 100,
                recentAttempts: recentAttempts.length
            },
            topStudents,
            quizStats,
            recentActivity: recentAttempts.slice(0, 10).map(result => ({
                student: result.student,
                percentage: result.percentage,
                createdAt: result.createdAt
            })) // Last 10 recent attempts
        };

        console.log('Statistics calculated successfully:', {
            totalQuizzes,
            totalAttempts,
            topStudentsCount: topStudents.length,
            recentActivityCount: recentAttempts.length
        });

        res.json(statistics);
    } catch (error) {
        console.error("Get statistics error:", error);
        res.status(500).json({ message: "Server error", details: error.message });
    }
};

// Get detailed student progress
const getStudentProgress = async (req, res) => {
    try {
        const teacherId = req.user.id;
        const { studentId } = req.params;

        // Verify student exists
        const student = await Student.findById(studentId);
        if (!student) {
            return res.status(404).json({ message: "Student not found" });
        }

        // Get teacher's quizzes
        const quizzes = await Quiz.find({ createdBy: teacherId });
        const quizIds = quizzes.map(quiz => quiz._id);

        // Get student's results for this teacher's quizzes
        const studentResults = await QuizResult.find({
            student: studentId,
            quiz: { $in: quizIds }
        }).populate('quiz', 'title questions');

        // Calculate student statistics
        const totalAttempts = studentResults.length;
        const totalScore = studentResults.reduce((sum, result) => sum + result.percentage, 0);
        const averageScore = totalAttempts > 0 ? totalScore / totalAttempts : 0;

        // Get progress over time
        const progressData = studentResults
            .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
            .map((result, index) => ({
                attempt: index + 1,
                quizTitle: result.quiz.title,
                score: result.percentage,
                date: result.createdAt,
                totalQuestions: result.quiz.questions.length
            }));

        const studentProgress = {
            student: {
                id: student._id,
                username: student.username,
                fullName: student.fullName,
                email: student.email
            },
            statistics: {
                totalAttempts,
                totalScore,
                averageScore: Math.round(averageScore * 100) / 100,
                quizzesTaken: new Set(studentResults.map(r => r.quiz._id.toString())).size
            },
            progressData
        };

        res.json(studentProgress);
    } catch (error) {
        console.error("Get student progress error:", error);
        res.status(500).json({ message: "Server error", details: error.message });
    }
};

module.exports = {
    registerTeacher,
    loginTeacher,
    getTeacherProfile,
    updateTeacherProfile,
    changeTeacherPassword,
    getTeacherStatistics,
    getStudentProgress
};
