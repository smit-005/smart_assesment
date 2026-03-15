const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
    question: {
        type: String,
        required: true
    },
    question_type: {
        type: String,
        enum: ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'IMAGE_BASED'],
        default: 'MCQ'
    },
    options: [{
        type: String,
        required: true
    }],
    correctAnswer: {
        type: String,
        required: true
    },
    marks: {
        type: Number,
        required: true,
        default: 1,
        min: 1
    },
    image: {
        type: String,
        default: null
    }
});

const quizSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['manual', 'auto_generate', 'auto_upload'],
        default: 'manual'
    },
    questions: [questionSchema],
    code: {
        type: String,
        required: true,
        unique: true,
        length: 6
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Teacher',
        required: true
    },
    duration: {
        type: Number,
        required: true,
        min: 1,
        max: 99999999
    },
    startTime: {
        type: Date,
        default: null
    },
    endTime: {
        type: Date,
        default: null
    },
    isActive: {
        type: Boolean,
        default: false
    },
    questionCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Add the pre-save middleware to automatically set questionCount
quizSchema.pre('save', function (next) {
    if (Array.isArray(this.questions)) {
        this.questionCount = this.questions.length;
    } else {
        this.questionCount = 0;
    }
    next();
});

module.exports = mongoose.model('Quiz', quizSchema);