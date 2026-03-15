const mongoose = require('mongoose');

const questionBankSchema = new mongoose.Schema({
	category: { type: String, default: 'general' },
	difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
	question_text: { type: String, required: true },
	question_type: {
		type: String,
		enum: ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'IMAGE_BASED'],
		default: 'MCQ'
	},
	image_url: { type: String, default: null },
	options: [{ type: String }],
	correct_answer: { type: String, required: true }
}, { timestamps: true });

module.exports = mongoose.model('QuestionBank', questionBankSchema);


