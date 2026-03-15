const Quiz = require('../models/Quiz');
const QuizResult = require('../models/QuizResult');
const QuestionBank = require('../models/QuestionBank');
const { generateQuizCode, calculateEndTime, isQuizActive, validateQuizCode } = require('../utils/quizUtils');
const { parseExcelFile, validateExcelFile, getRandomQuestions } = require('../utils/excelParser');
const { parsePdfToQuestions } = require('../utils/pdfParser');
const { generateQuizAnswerKey, generateQuizAnalyticsReport } = require('../utils/pdfGenerator');
const { generateQuizAnalyticsExcel, generateSimpleQuizExcel } = require('../utils/excelExporter');

// Create quiz - legacy MCQ-only (kept for backward compatibility)
const createQuiz = async (req, res) => {
    try {
        const { title, questions, duration } = req.body;
        const teacherId = req.user.id;

        // Validate input
        // Note: duration is quiz activation time in minutes, not per-question time
        if (!title || !questions || !duration || questions.length === 0) {
            return res.status(400).json({
                message: "Title, questions, and quiz activation duration are required"
            });
        }

        // Validate questions structure and add default marks if not provided
        for (let question of questions) {
            if (!question.question || !question.options || !question.correctAnswer) {
                return res.status(400).json({
                    message: "Each question must have question text, options, and correct answer"
                });
            }
            if (question.options.length < 2) {
                return res.status(400).json({
                    message: "Each question must have at least 2 options"
                });
            }
            // Set default marks if not provided
            if (!question.marks || question.marks < 1) {
                question.marks = 1;
            }
        }

        // Generate unique quiz code
        let quizCode;
        let isUnique = false;
        while (!isUnique) {
            quizCode = generateQuizCode();
            const existingQuiz = await Quiz.findOne({ code: quizCode });
            if (!existingQuiz) {
                isUnique = true;
            }
        }

        // Create new quiz
        const newQuiz = new Quiz({
            title,
            questions,
            code: quizCode,
            createdBy: teacherId,
            duration
        });

        await newQuiz.save();

        res.status(201).json({
            message: "Quiz created successfully",
            quizId: newQuiz._id,
            code: quizCode
        });

    } catch (error) {
        console.error("Quiz creation error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Create quiz (manual) supporting multiple question types
const createQuizManual = async (req, res) => {
    try {
        const { title, duration, questions } = req.body;
        const teacherId = req.user.id;

        if (!title || !duration || !Array.isArray(questions) || questions.length === 0) {
            return res.status(400).json({ message: 'Title, quiz activation duration and questions are required' });
        }

        const normalized = [];
        for (const q of questions) {
            const type = (q.question_type || q.type || 'MCQ').toUpperCase();
            if (!['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'IMAGE_BASED'].includes(type)) {
                return res.status(400).json({ message: `Unsupported question type: ${type}` });
            }
            const base = {
                question: q.question_text || q.question,
                question_type: type,
                options: Array.isArray(q.options) ? q.options.filter(Boolean) : [],
                correctAnswer: q.correct_answer || q.correctAnswer,
                marks: q.marks && q.marks > 0 ? q.marks : 1,
                image: q.image_url || q.image || null
            };
            if (!base.question || !base.correctAnswer) {
                return res.status(400).json({ message: 'Each question requires text and correct answer' });
            }
            if ((type === 'MCQ' || type === 'IMAGE_BASED') && base.options.length < 2) {
                return res.status(400).json({ message: 'MCQ/Image-based questions need at least 2 options' });
            }
            if (type === 'TRUE_FALSE' && base.options.length === 0) {
                base.options = ['True', 'False'];
            }
            normalized.push(base);
        }

        let quizCode;
        while (true) {
            quizCode = generateQuizCode();
            const exists = await Quiz.findOne({ code: quizCode });
            if (!exists) break;
        }

        const newQuiz = new Quiz({
            title,
            duration,
            questions: normalized,
            code: quizCode,
            createdBy: teacherId,
            type: 'manual'
        });
        await newQuiz.save();

        return res.status(201).json({
            message: 'Quiz created successfully',
            quizId: newQuiz._id,
            code: quizCode
        });
    } catch (error) {
        console.error('Manual quiz creation error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};
// Auto-generate quiz from QuestionBank
const createQuizAutoGenerate = async (req, res) => {
    try {
        const { title, duration, questionCount, category, difficulty } = req.body;
        const teacherId = req.user.id;
        if (!title || !duration || !questionCount) {
            return res.status(400).json({ message: 'Title, quiz activation duration and questionCount are required' });
        }

        const filter = {};
        if (category) filter.category = category;
        if (difficulty) filter.difficulty = difficulty;

        const bankQuestions = await QuestionBank.find(filter).lean();
        if (!bankQuestions || bankQuestions.length === 0) {
            return res.status(404).json({ message: 'No questions available in QuestionBank for given filters' });
        }

        const selected = getRandomQuestions(bankQuestions, Number(questionCount)).map(q => ({
            question: q.question_text,
            question_type: q.question_type || 'MCQ',
            options: Array.isArray(q.options) ? q.options : [],
            correctAnswer: q.correct_answer,
            marks: 1,
            image: q.image_url || null
        }));

        let quizCode;
        while (true) {
            quizCode = generateQuizCode();
            const exists = await Quiz.findOne({ code: quizCode });
            if (!exists) break;
        }

        const newQuiz = new Quiz({
            title,
            duration,
            questions: selected,
            code: quizCode,
            createdBy: teacherId,
            type: 'auto_generate'
        });
        await newQuiz.save();

        return res.status(201).json({
            message: 'Auto-generated quiz created successfully',
            quizId: newQuiz._id,
            code: quizCode,
            totalQuestions: selected.length
        });
    } catch (error) {
        console.error('Auto-generate quiz error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

// Auto-create from uploaded Excel file
const createQuizAutoUpload = async (req, res) => {
    try {
        const { title, duration, questionCount } = req.body;
        const teacherId = req.user.id;
        if (!title || !duration || !questionCount) {
            return res.status(400).json({ message: 'Title, quiz activation duration and questionCount are required' });
        }
        if (!req.file) {
            return res.status(400).json({ message: 'Excel file is required' });
        }

        // Parse Excel file
        let allQuestions;
        try {
            allQuestions = parseExcelFile(req.file.buffer);
        } catch (error) {
            return res.status(400).json({ message: `Excel parsing error: ${error.message}` });
        }

        if (allQuestions.length === 0) {
            return res.status(400).json({ message: 'No valid questions found in Excel file' });
        }
        const selectedQuestions = getRandomQuestions(allQuestions, Number(questionCount));

        let quizCode;
        while (true) {
            quizCode = generateQuizCode();
            const exists = await Quiz.findOne({ code: quizCode });
            if (!exists) break;
        }

        const normalized = selectedQuestions.map(q => ({
            question: q.question || q.question_text,
            question_type: q.question_type || 'MCQ',
            options: q.options || [],
            correctAnswer: q.correctAnswer || q.correct_answer,
            marks: q.marks || 1,
            image: q.image || q.image_url || null
        }));

        const newQuiz = new Quiz({
            title,
            duration,
            questions: normalized,
            code: quizCode,
            createdBy: teacherId,
            type: 'auto_upload'
        });
        await newQuiz.save();

        return res.status(201).json({
            message: 'Quiz created successfully from Excel file',
            quizId: newQuiz._id,
            code: quizCode,
            totalQuestions: normalized.length,
            questionsFromFile: allQuestions.length
        });
    } catch (error) {
        console.error('Auto-upload quiz error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

// Get quiz by join code
const getQuizByCode = async (req, res) => {
    try {
        const { code } = req.params;
        if (!validateQuizCode(code)) {
            return res.status(400).json({ message: 'Invalid code format. Must be 6 digits.' });
        }
        const quiz = await Quiz.findOne({ code }).lean();
        if (!quiz) return res.status(404).json({ message: 'Quiz not found' });

        // Include images in the response
        const quizWithImages = {
            ...quiz,
            questions: quiz.questions.map(q => ({
                ...q,
                image: q.image || null
            }))
        };

        return res.status(200).json({ quiz: quizWithImages });
    } catch (error) {
        console.error('Get quiz by code error:', error);
        return res.status(500).json({ message: 'Server error' });
    }
};

// Start quiz (set start and end time)
const startQuiz = async (req, res) => {
    try {
        const { quizId } = req.params;
        const teacherId = req.user.id;

        // Find quiz and verify ownership
        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({ message: "Quiz not found" });
        }

        if (quiz.createdBy.toString() !== teacherId) {
            return res.status(403).json({ message: "Not authorized to start this quiz" });
        }

        if (quiz.isActive) {
            return res.status(400).json({ message: "Quiz is already active" });
        }

        // Set start time to now and calculate end time
        const startTime = new Date();
        const endTime = calculateEndTime(startTime, quiz.duration);

        quiz.startTime = startTime;
        quiz.endTime = endTime;
        quiz.isActive = true;

        await quiz.save();

        res.status(200).json({
            message: "Quiz started successfully",
            startTime: startTime,
            endTime: endTime,
            duration: quiz.duration
        });

    } catch (error) {
        console.error("Quiz start error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Join quiz with code
const joinQuiz = async (req, res) => {
    try {
        const { code } = req.body;

        // Validate quiz code format
        if (!validateQuizCode(code)) {
            return res.status(400).json({
                message: "Invalid quiz code format. Must be 6 digits."
            });
        }

        // Find quiz by code
        const quiz = await Quiz.findOne({ code }).populate('createdBy', 'firstName lastName');
        if (!quiz) {
            return res.status(404).json({ message: "Quiz not found" });
        }

        // Check if quiz is active
        if (!quiz.isActive) {
            return res.status(400).json({ message: "Quiz is not active" });
        }

        // Check if quiz is currently valid (between start and end time)
        if (!isQuizActive(quiz)) {
            return res.status(400).json({ message: "Quiz has expired or not started yet" });
        }

        // Return quiz details (without correct answers)
        const quizForStudent = {
            id: quiz._id,
            title: quiz.title,
            questions: quiz.questions.map(q => ({
                question: q.question,
                options: q.options,
                image: q.image || null
            })),
            duration: quiz.duration,
            startTime: quiz.startTime,
            endTime: quiz.endTime,
            createdBy: quiz.createdBy
        };

        res.status(200).json({
            message: "Quiz joined successfully",
            quiz: quizForStudent
        });

    } catch (error) {
        console.error("Quiz join error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Get all quizzes created by a teacher
const getTeacherQuizzes = async (req, res) => {
    try {
        const teacherId = req.user.id;

        const quizzes = await Quiz.find({ createdBy: teacherId })
            .select('title code duration startTime endTime isActive createdAt questionCount questions')
            .sort({ createdAt: -1 });

        const quizzesWithCounts = quizzes.map(q => ({
            ...q.toObject(),
            questionCount: q.questionCount ?? (q.questions ? q.questions.length : 0)
        }));

        res.status(200).json({ quizzes: quizzesWithCounts });
    } catch (error) {
        console.error("Get teacher quizzes error:", error);
        res.status(500).json({ message: "Server error" });
    }
};



// Submit quiz answers and calculate results
const submitQuiz = async (req, res) => {
    try {
        const { quizId, answers, timeTaken } = req.body;
        const studentId = req.user.id;

        // Validate required fields
        if (!quizId) {
            return res.status(400).json({ message: "Quiz ID is required" });
        }
        if (!answers || !Array.isArray(answers)) {
            return res.status(400).json({ message: "Answers array is required" });
        }
        if (timeTaken === undefined || timeTaken === null) {
            return res.status(400).json({ message: "Time taken is required" });
        }

        // Convert quizId to ObjectId if it's a string
        let quizObjectId;
        try {
            const mongoose = require('mongoose');
            quizObjectId = mongoose.Types.ObjectId.isValid(quizId) ? quizId : new mongoose.Types.ObjectId(quizId);
        } catch (error) {
            console.error('Invalid quiz ID format:', quizId);
            return res.status(400).json({ message: "Invalid quiz ID format" });
        }

        // Find quiz and verify it's active
        const quiz = await Quiz.findById(quizObjectId);
        if (!quiz) {
            console.log('Quiz not found:', quizObjectId);
            return res.status(404).json({ message: "Quiz not found" });
        }

        if (!quiz.isActive) {
            return res.status(400).json({ message: "Quiz is not active" });
        }

        // Check if quiz has expired
        if (new Date() > quiz.endTime) {
            return res.status(400).json({ message: "Quiz has expired" });
        }

        // Check if student has already attempted this quiz
        const existingResult = await QuizResult.findOne({ student: studentId, quiz: quizObjectId });
        if (existingResult) {
            return res.status(400).json({ message: "You have already attempted this quiz" });
        }

        // Validate answers array length matches questions
        if (answers.length !== quiz.questions.length) {
            return res.status(400).json({
                message: `Expected ${quiz.questions.length} answers, got ${answers.length}`
            });
        }

        // Calculate results
        let totalMarks = 0;
        let earnedMarks = 0;
        const calculatedAnswers = [];

        for (let i = 0; i < quiz.questions.length; i++) {
            const question = quiz.questions[i];
            const studentAnswer = answers[i] || null;

            // Case-insensitive checking for short answer questions
            let isCorrect = false;
            if (question.question_type === 'SHORT_ANSWER') {
                // For short answers, compare case-insensitively and trim whitespace
                const studentAnswerTrimmed = studentAnswer ? studentAnswer.trim().toLowerCase() : '';
                const correctAnswerTrimmed = question.correctAnswer ? question.correctAnswer.trim().toLowerCase() : '';
                isCorrect = studentAnswerTrimmed === correctAnswerTrimmed;
            } else {
                // For MCQ and IMAGE_BASED questions, exact match
                isCorrect = studentAnswer === question.correctAnswer;
            }

            totalMarks += question.marks || 1; // Default to 1 mark if not specified
            const questionEarnedMarks = isCorrect ? (question.marks || 1) : 0;
            earnedMarks += questionEarnedMarks;

            calculatedAnswers.push({
                questionIndex: i,
                selectedAnswer: studentAnswer,
                correctAnswer: question.correctAnswer,
                isCorrect: isCorrect,
                marks: question.marks || 1,
                earnedMarks: questionEarnedMarks
            });
        }

        const percentage = Math.round((earnedMarks / totalMarks) * 100);

        // Create quiz result
        const quizResult = new QuizResult({
            student: studentId,
            quiz: quizObjectId,
            answers: calculatedAnswers,
            totalMarks,
            earnedMarks,
            percentage,
            timeTaken,
            status: 'completed'
        });

        await quizResult.save();
        console.log('Quiz result saved successfully for student:', studentId);

        res.status(200).json({
            message: "Quiz submitted successfully",
            result: {
                totalMarks,
                earnedMarks,
                percentage,
                answers: calculatedAnswers
            }
        });

    } catch (error) {
        console.error("Quiz submission error:", error);
        res.status(500).json({ message: "Server error: " + error.message });
    }
};

// Get quiz results for a specific quiz (teacher view)
const getQuizResults = async (req, res) => {
    try {
        const { quizId } = req.params;
        const teacherId = req.user.id;

        // Find quiz and verify ownership
        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({ message: "Quiz not found" });
        }

        if (quiz.createdBy.toString() !== teacherId) {
            return res.status(403).json({ message: "Not authorized to view results for this quiz" });
        }

        // Get all results for this quiz
        const results = await QuizResult.find({ quiz: quizId })
            .populate('student', 'username email fullName firstName lastName')
            .sort({ earnedMarks: -1, completedAt: -1 });

        // Calculate statistics
        const totalAttempts = results.length;
        const averageScore = totalAttempts > 0 ?
            Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / totalAttempts) : 0;
        const highestScore = totalAttempts > 0 ? Math.max(...results.map(r => r.percentage)) : 0;
        const lowestScore = totalAttempts > 0 ? Math.min(...results.map(r => r.percentage)) : 0;

        res.status(200).json({
            quiz: {
                title: quiz.title,
                totalQuestions: quiz.questions.length,
                totalMarks: quiz.questions.reduce((sum, q) => sum + q.marks, 0)
            },
            statistics: {
                totalAttempts,
                averageScore,
                highestScore,
                lowestScore
            },
            results
        });

    } catch (error) {
        console.error("Get quiz results error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Get student's quiz history
const getStudentQuizHistory = async (req, res) => {
    try {
        const studentId = req.user.id;

        const results = await QuizResult.find({ student: studentId })
            .populate('quiz', 'title code')
            .sort({ completedAt: -1 });

        res.status(200).json({ results });

    } catch (error) {
        console.error("Get student quiz history error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Create quiz from Excel file
const createQuizFromExcel = async (req, res) => {
    try {
        const { title, duration, questionCount } = req.body;
        const teacherId = req.user.id;

        // Validate input
        if (!title || !duration || !questionCount) {
            return res.status(400).json({
                message: "Title, duration, and question count are required"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Excel file is required"
            });
        }

        // Parse Excel file
        let allQuestions;
        try {
            allQuestions = parseExcelFile(req.file.buffer);
        } catch (error) {
            return res.status(400).json({
                message: error.message
            });
        }

        // Validate question count
        if (questionCount > allQuestions.length) {
            return res.status(400).json({
                message: `Requested ${questionCount} questions but only ${allQuestions.length} questions found in file`
            });
        }

        // Select random questions
        const selectedQuestions = getRandomQuestions(allQuestions, questionCount);

        // Generate unique quiz code
        let quizCode;
        let isUnique = false;
        while (!isUnique) {
            quizCode = generateQuizCode();
            const existingQuiz = await Quiz.findOne({ code: quizCode });
            if (!existingQuiz) {
                isUnique = true;
            }
        }

        // Create new quiz
        const newQuiz = new Quiz({
            title,
            questions: selectedQuestions,
            code: quizCode,
            createdBy: teacherId,
            duration
        });

        await newQuiz.save();

        res.status(201).json({
            message: "Quiz created successfully from Excel file",
            quizId: newQuiz._id,
            code: quizCode,
            totalQuestions: selectedQuestions.length,
            questionsFromFile: allQuestions.length
        });

    } catch (error) {
        console.error("Excel quiz creation error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Validate Excel file
const validateExcelFileUpload = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: "Excel file is required"
            });
        }

        const validation = validateExcelFile(req.file.buffer);

        res.status(200).json(validation);

    } catch (error) {
        console.error("Excel validation error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Download quiz answers as PDF
const downloadQuizAnswers = async (req, res) => {
    try {
        const { quizId } = req.params;
        const teacherId = req.user.id;

        // Find quiz and verify ownership
        const quiz = await Quiz.findById(quizId);
        if (!quiz) {
            return res.status(404).json({ message: "Quiz not found" });
        }

        if (quiz.createdBy.toString() !== teacherId) {
            return res.status(403).json({ message: "Not authorized to access this quiz" });
        }

        // Generate PDF
        const pdfBuffer = await generateQuizAnswerKey(quiz);

        // Set response headers
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${quiz.title.replace(/[^a-zA-Z0-9]/g, '_')}_answers.pdf"`);
        res.setHeader('Content-Length', pdfBuffer.length);

        // Send PDF
        res.send(pdfBuffer);

    } catch (error) {
        console.error("Download quiz answers error:", error);
        res.status(500).json({ message: "Server error" });
    }
};

// Export quiz results to Excel
const exportQuizToExcel = async (req, res) => {
    try {
        const { quizId } = req.params;
        const teacherId = req.user.id;

        // Get quiz with results
        const quiz = await Quiz.findOne({ _id: quizId, createdBy: teacherId })
            .populate('questions')
            .lean();

        if (!quiz) {
            return res.status(404).json({ message: 'Quiz not found' });
        }

        // Get all results for this quiz
        const results = await QuizResult.find({ quizId: quizId })
            .populate('student', 'username email fullName')
            .lean();

        // Generate Excel file
        const excelBuffer = generateQuizAnalyticsExcel(quiz, results);

        // Set response headers
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${quiz.title.replace(/[^a-zA-Z0-9]/g, '_')}_analytics.xlsx"`);
        res.setHeader('Content-Length', excelBuffer.length);

        // Send the Excel file
        res.send(excelBuffer);

    } catch (error) {
        console.error('Export Excel error:', error);
        res.status(500).json({ message: 'Failed to export Excel file' });
    }
};

// Get enhanced analytics data
const getQuizAnalytics = async (req, res) => {
    try {
        const teacherId = req.user.id;

        // Get all quizzes for this teacher
        const quizzes = await Quiz.find({ createdBy: teacherId })
            .populate('questions')
            .lean();

        // Get all results for these quizzes
        const quizIds = quizzes.map(q => q._id);
        const results = await QuizResult.find({ quizId: { $in: quizIds } })
            .populate('student', 'username email fullName')
            .lean();

        // Calculate analytics
        const analytics = {
            totalQuizzes: quizzes.length,
            totalAttempts: results.length,
            averageScore: results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length) : 0,
            scoreDistribution: {
                excellent: results.filter(r => r.percentage >= 90).length,
                good: results.filter(r => r.percentage >= 80 && r.percentage < 90).length,
                average: results.filter(r => r.percentage >= 70 && r.percentage < 80).length,
                belowAverage: results.filter(r => r.percentage >= 60 && r.percentage < 70).length,
                poor: results.filter(r => r.percentage < 60).length
            },
            performanceTrends: [], // This would need date-based grouping
            completionRates: quizzes.map(quiz => {
                const quizResults = results.filter(r => r.quizId.toString() === quiz._id.toString());
                return {
                    quiz: quiz.title,
                    completed: quizResults.length,
                    total: quiz.maxAttempts || 100 // Assuming max attempts
                };
            }),
            quizPerformance: quizzes.map(quiz => {
                const quizResults = results.filter(r => r.quizId.toString() === quiz._id.toString());
                const avgScore = quizResults.length > 0 ?
                    Math.round(quizResults.reduce((sum, r) => sum + r.percentage, 0) / quizResults.length) : 0;

                return {
                    ...quiz,
                    attempts: quizResults.length,
                    averageScore: avgScore,
                    questionCount: quiz.questions.length
                };
            })
        };

        res.json(analytics);

    } catch (error) {
        console.error('Get analytics error:', error);
        res.status(500).json({ message: 'Failed to get analytics data' });
    }
};

// Upload image for quiz questions
const uploadImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No image file provided' });
        }

        // Convert buffer to base64
        const base64Image = req.file.buffer.toString('base64');
        const imageUrl = `data:${req.file.mimetype};base64,${base64Image}`;

        res.json({
            message: 'Image uploaded successfully',
            imageUrl: imageUrl
        });

    } catch (error) {
        console.error('Image upload error:', error);
        res.status(500).json({ message: 'Failed to upload image' });
    }
};

// Download comprehensive quiz analytics report
const downloadQuizAnalyticsReport = async (req, res) => {
    try {
        const { quizId } = req.params;
        const teacherId = req.user.id;

        // Find quiz and verify ownership
        const quiz = await Quiz.findById(quizId).populate('createdBy');
        if (!quiz) {
            return res.status(404).json({ message: 'Quiz not found' });
        }

        if (quiz.createdBy._id.toString() !== teacherId) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Get quiz results with student data
        const results = await QuizResult.find({ quiz: quizId })
            .populate('student', 'username fullName email firstName lastName')
            .sort({ percentage: -1 });

        if (results.length === 0) {
            return res.status(400).json({ message: 'No results found for this quiz' });
        }

        // Calculate statistics
        const statistics = {
            totalAttempts: results.length,
            averageScore: results.reduce((sum, result) => sum + result.percentage, 0) / results.length,
            highestScore: Math.max(...results.map(r => r.percentage)),
            lowestScore: Math.min(...results.map(r => r.percentage))
        };

        // Generate analytics report
        const pdfBuffer = await generateQuizAnalyticsReport(quiz, results, statistics);

        // Set response headers
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${quiz.title.replace(/[^a-zA-Z0-9]/g, '_')}_Analytics_Report.pdf"`);
        res.setHeader('Content-Length', pdfBuffer.length);

        res.send(pdfBuffer);

    } catch (error) {
        console.error('Download analytics report error:', error);
        res.status(500).json({ message: 'Failed to generate analytics report' });
    }
};

module.exports = {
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
};
