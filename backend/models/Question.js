const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
	quiz_id: {
		type: mongoose.Schema.Types.ObjectId,
		ref: 'Quiz',
		required: true
	},
	question_text: {
		type: String,
		required: true
	},
	question_type: {
		type: String,
		enum: ['MCQ', 'TRUE_FALSE', 'FILL_BLANK', 'SHORT_ANSWER', 'IMAGE_BASED'],
		required: true
	},
	image_url: {
		type: String,
		default: null
	},
	correct_answer: {
		type: String,
		required: true
	}
}, {
	timestamps: true
});

module.exports = mongoose.model('Question', questionSchema);


