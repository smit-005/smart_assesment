const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
    questionIndex: {
        type: Number,
        required: true
    },
    selectedAnswer: {
        type: String,
        required: true
    },
    correctAnswer: {
        type: String,
        required: true
    },
    isCorrect: {
        type: Boolean,
        required: true
    },
    marks: {
        type: Number,
        required: true
    },
    earnedMarks: {
        type: Number,
        required: true
    }
});

const quizResultSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        required: true
    },
    quiz: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Quiz',
        required: true
    },
    answers: [answerSchema],
    totalMarks: {
        type: Number,
        required: true
    },
    earnedMarks: {
        type: Number,
        required: true
    },
    percentage: {
        type: Number,
        required: true
    },
    timeTaken: {
        type: Number, // in seconds
        required: true
    },
    completedAt: {
        type: Date,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['completed', 'timeout', 'abandoned'],
        default: 'completed'
    }
}, {
    timestamps: true
});

// Index for efficient queries
quizResultSchema.index({ student: 1, quiz: 1 });
quizResultSchema.index({ quiz: 1, earnedMarks: -1 });

module.exports = mongoose.model('QuizResult', quizResultSchema);
