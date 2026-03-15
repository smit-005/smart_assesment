const XLSX = require('xlsx');

/**
 * Parse Excel file and extract quiz questions
 * Expected format: question, A, B, C, D, Correct
 * @param {Buffer} fileBuffer - The uploaded Excel file buffer
 * @returns {Array} Array of parsed questions
 */
const parseExcelFile = (fileBuffer) => {
    try {
        // Read the Excel file
        const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
        
        // Get the first sheet
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Convert to JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        // Validate headers
        if (jsonData.length < 2) {
            throw new Error('Excel file must have at least a header row and one data row');
        }
        
        const headers = jsonData[0];
        const expectedHeaders = ['question', 'A', 'B', 'C', 'D', 'Correct'];
        
        // Check if headers match expected format
        for (let i = 0; i < expectedHeaders.length; i++) {
            if (!headers[i] || headers[i].toString().toLowerCase() !== expectedHeaders[i].toLowerCase()) {
                throw new Error(`Invalid header format. Expected: ${expectedHeaders.join(', ')}`);
            }
        }
        
        // Parse questions from data rows
        const questions = [];
        
        for (let i = 1; i < jsonData.length; i++) {
            const row = jsonData[i];
            
            // Skip empty rows
            if (!row || row.length === 0 || !row[0]) {
                continue;
            }
            
            // Extract question data
            const questionText = row[0]?.toString().trim();
            const optionA = row[1]?.toString().trim() || '';
            const optionB = row[2]?.toString().trim() || '';
            const optionC = row[3]?.toString().trim() || '';
            const optionD = row[4]?.toString().trim() || '';
            const correctAnswer = row[5]?.toString().trim() || '';
            
            // Validate question data
            if (!questionText) {
                throw new Error(`Row ${i + 1}: Question text is required`);
            }
            
            if (!optionA && !optionB && !optionC && !optionD) {
                throw new Error(`Row ${i + 1}: At least one option is required`);
            }
            
            if (!correctAnswer) {
                throw new Error(`Row ${i + 1}: Correct answer is required`);
            }
            
            // Parse correct answer
            let correctOption = '';
            let correctValue = '';
            
            // Handle different formats in the Correct column
            if (correctAnswer.includes(' ')) {
                // Format: "value letter" (e.g., "10 B", "4000 D")
                const parts = correctAnswer.split(' ');
                if (parts.length >= 2) {
                    correctValue = parts[0];
                    correctOption = parts[1].toUpperCase();
                }
            } else {
                // Format: just the letter (e.g., "A", "B")
                correctOption = correctAnswer.toUpperCase();
            }
            
            // Validate correct option
            if (!['A', 'B', 'C', 'D'].includes(correctOption)) {
                throw new Error(`Row ${i + 1}: Correct answer must be A, B, C, or D`);
            }
            
            // Build options array, filtering out empty options
            const options = [];
            const optionMap = { A: optionA, B: optionB, C: optionC, D: optionD };
            
            // Add non-empty options to the array
            if (optionA) options.push(optionA);
            if (optionB) options.push(optionB);
            if (optionC) options.push(optionC);
            if (optionD) options.push(optionD);
            
            // Validate that the correct option exists and is not empty
            if (!optionMap[correctOption]) {
                throw new Error(`Row ${i + 1}: Correct option ${correctOption} is empty or does not exist`);
            }
            
            // Find the index of the correct option in the filtered options array
            const correctIndex = options.indexOf(optionMap[correctOption]);
            if (correctIndex === -1) {
                throw new Error(`Row ${i + 1}: Correct option ${correctOption} does not exist in the provided options`);
            }
            
            // For the mixed format (e.g., "4000 D"), we need to ensure the option exists
            // but we don't validate the actual value since it might be different
            if (correctValue && options[correctIndex] && options[correctIndex] !== correctValue) {
                console.warn(`Row ${i + 1}: Warning - Correct value "${correctValue}" doesn't match option ${correctOption} value "${options[correctIndex]}"`);
            }
            
            // Create question object
            const question = {
                question: questionText,
                options: options,
                correctAnswer: optionMap[correctOption], // Store the actual option text
                marks: 1 // Default marks
            };
            
            questions.push(question);
        }
        
        if (questions.length === 0) {
            throw new Error('No valid questions found in the Excel file');
        }
        
        return questions;
        
    } catch (error) {
        throw new Error(`Excel parsing error: ${error.message}`);
    }
};

/**
 * Validate Excel file format before parsing
 * @param {Buffer} fileBuffer - The uploaded Excel file buffer
 * @returns {Object} Validation result with questions count
 */
const validateExcelFile = (fileBuffer) => {
    try {
        const questions = parseExcelFile(fileBuffer);
        return {
            isValid: true,
            questionsCount: questions.length,
            message: `File is valid. Found ${questions.length} questions.`
        };
    } catch (error) {
        return {
            isValid: false,
            questionsCount: 0,
            message: error.message
        };
    }
};

/**
 * Get random questions from the parsed questions
 * @param {Array} questions - Array of all questions
 * @param {number} count - Number of questions to select
 * @returns {Array} Randomly selected questions
 */
const getRandomQuestions = (questions, count) => {
    if (count >= questions.length) {
        return questions;
    }
    
    // Shuffle array and take first 'count' elements
    const shuffled = [...questions].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
};

module.exports = {
    parseExcelFile,
    validateExcelFile,
    getRandomQuestions
};
