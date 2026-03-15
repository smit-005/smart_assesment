const pdfParse = require('pdf-parse');

// Very basic PDF parser that expects questions in lines with a simple pattern.
// Recommended pattern per question:
// Q: <question text>
// A) option1
// B) option2
// C) option3
// D) option4
// Answer: <A|B|C|D|True|False|text>

const parsePdfToQuestions = async (buffer) => {
	const data = await pdfParse(buffer);
	const text = data.text || '';
	const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

	const questions = [];
	let i = 0;
	while (i < lines.length) {
		if (/^Q\s*[:\-]/i.test(lines[i]) || /^Q\d*[:\-]/i.test(lines[i]) || /^Question/i.test(lines[i])) {
			const qLine = lines[i].replace(/^Q(uestion)?\d*[:\-]?\s*/i, '');
			const optionLines = [];
			let answerLine = null;
			i++;
			while (i < lines.length && !/^Q|^Question/i.test(lines[i])) {
				if (/^Answer\s*[:\-]/i.test(lines[i])) {
					answerLine = lines[i].replace(/^Answer\s*[:\-]\s*/i, '').trim();
					i++;
					break;
				}
				optionLines.push(lines[i]);
				i++;
			}

			let options = optionLines
				.filter(l => /^[A-D]\)/i.test(l) || /^[A-D][.:\-]/i.test(l))
				.map(l => l.replace(/^[A-D][) .:\-]+/i, '').trim())
				.filter(Boolean);

			let question_type = 'MCQ';
			let correctAnswer = answerLine || '';
			if (/^(true|false)$/i.test(correctAnswer)) {
				question_type = 'TRUE_FALSE';
				options = ['True', 'False'];
			}
			if (!correctAnswer && options.length === 0) {
				question_type = 'SHORT_ANSWER';
			}

			questions.push({
				question: qLine,
				question_type,
				options,
				correctAnswer: correctAnswer || (options[0] || '') ,
				marks: 1
			});
			continue; // do not increment i here because outer while controls it
		}
		i++;
	}

	return questions;
};

module.exports = { parsePdfToQuestions };


