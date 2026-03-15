const XLSX = require('xlsx');

/**
 * Generate comprehensive Excel report for quiz analytics
 * @param {Object} quiz - Quiz object with questions and results
 * @param {Array} results - Array of quiz results
 * @returns {Buffer} Excel file buffer
 */
const generateQuizAnalyticsExcel = (quiz, results) => {
    try {
        // Create a new workbook
        const workbook = XLSX.utils.book_new();

        // 1. Quiz Overview Sheet
        const overviewData = [
            ['Quiz Analytics Report', ''],
            ['Generated on', new Date().toLocaleString()],
            ['', ''],
            ['Quiz Information', ''],
            ['Quiz Title', quiz.title],
            ['Quiz Code', quiz.code],
            ['Total Questions', quiz.questions.length],
            ['Duration (minutes)', quiz.duration],
            ['Created Date', new Date(quiz.createdAt).toLocaleDateString()],
            ['Status', quiz.isActive ? 'Active' : 'Inactive'],
            ['', ''],
            ['Performance Summary', ''],
            ['Total Attempts', results.length],
            ['Average Score (%)', results.length > 0 ? Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / results.length) : 0],
            ['Highest Score (%)', results.length > 0 ? Math.max(...results.map(r => r.percentage)) : 0],
            ['Lowest Score (%)', results.length > 0 ? Math.min(...results.map(r => r.percentage)) : 0],
            ['Completion Rate (%)', results.length > 0 ? 100 : 0]
        ];

        const overviewSheet = XLSX.utils.aoa_to_sheet(overviewData);
        
        // Style the overview sheet
        overviewSheet['!cols'] = [
            { width: 25 },
            { width: 20 }
        ];

        XLSX.utils.book_append_sheet(workbook, overviewSheet, 'Overview');

        // 2. Student Results Sheet
        const studentResultsData = [
            ['Student Results', '', '', '', '', '', ''],
            ['Student Name', 'Email', 'Score (%)', 'Marks Earned', 'Total Marks', 'Time Taken (min)', 'Submitted At']
        ];

        results.forEach(result => {
            const timeTaken = result.timeTaken ? Math.round(result.timeTaken / 60) : 0;
            studentResultsData.push([
                result.student?.username || 'Unknown',
                result.student?.email || 'N/A',
                result.percentage || 0,
                result.earnedMarks || 0,
                result.totalMarks || 0,
                timeTaken,
                new Date(result.completedAt || result.createdAt).toLocaleString()
            ]);
        });

        const studentResultsSheet = XLSX.utils.aoa_to_sheet(studentResultsData);
        
        // Style the student results sheet
        studentResultsSheet['!cols'] = [
            { width: 20 },
            { width: 25 },
            { width: 12 },
            { width: 15 },
            { width: 15 },
            { width: 15 },
            { width: 20 }
        ];

        XLSX.utils.book_append_sheet(workbook, studentResultsSheet, 'Student Results');

        // 3. Question Analysis Sheet
        const questionAnalysisData = [
            ['Question Analysis', '', '', '', '', ''],
            ['Question #', 'Question Text', 'Correct Answer', 'Marks', 'Success Rate (%)', 'Common Wrong Answers']
        ];

        quiz.questions.forEach((question, index) => {
            // Calculate success rate for this question
            let correctCount = 0;
            let totalAttempts = 0;
            const wrongAnswers = {};

            results.forEach(result => {
                if (result.answers && result.answers[index]) {
                    totalAttempts++;
                    const studentAnswer = result.answers[index].selectedAnswer;
                    if (studentAnswer === question.correctAnswer) {
                        correctCount++;
                    } else if (studentAnswer) {
                        wrongAnswers[studentAnswer] = (wrongAnswers[studentAnswer] || 0) + 1;
                    }
                }
            });

            const successRate = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;
            const commonWrong = Object.entries(wrongAnswers)
                .sort(([,a], [,b]) => b - a)
                .slice(0, 3)
                .map(([answer, count]) => `${answer} (${count})`)
                .join(', ');

            questionAnalysisData.push([
                index + 1,
                question.question.length > 50 ? question.question.substring(0, 50) + '...' : question.question,
                question.correctAnswer,
                question.marks || 1,
                successRate,
                commonWrong || 'N/A'
            ]);
        });

        const questionAnalysisSheet = XLSX.utils.aoa_to_sheet(questionAnalysisData);
        
        // Style the question analysis sheet
        questionAnalysisSheet['!cols'] = [
            { width: 12 },
            { width: 40 },
            { width: 20 },
            { width: 10 },
            { width: 15 },
            { width: 30 }
        ];

        XLSX.utils.book_append_sheet(workbook, questionAnalysisSheet, 'Question Analysis');

        // 4. Score Distribution Sheet
        const scoreRanges = [
            { range: '90-100%', label: 'Excellent' },
            { range: '80-89%', label: 'Good' },
            { range: '70-79%', label: 'Average' },
            { range: '60-69%', label: 'Below Average' },
            { range: '0-59%', label: 'Poor' }
        ];

        const scoreDistributionData = [
            ['Score Distribution', '', ''],
            ['Score Range', 'Grade', 'Count', 'Percentage']
        ];

        scoreRanges.forEach(range => {
            const count = results.filter(r => {
                const score = r.percentage || 0;
                const min = parseInt(range.range.split('-')[0]);
                const max = parseInt(range.range.split('-')[1].replace('%', ''));
                return score >= min && score <= max;
            }).length;

            const percentage = results.length > 0 ? Math.round((count / results.length) * 100) : 0;

            scoreDistributionData.push([
                range.range,
                range.label,
                count,
                percentage + '%'
            ]);
        });

        const scoreDistributionSheet = XLSX.utils.aoa_to_sheet(scoreDistributionData);
        
        // Style the score distribution sheet
        scoreDistributionSheet['!cols'] = [
            { width: 15 },
            { width: 15 },
            { width: 10 },
            { width: 15 }
        ];

        XLSX.utils.book_append_sheet(workbook, scoreDistributionSheet, 'Score Distribution');

        // 5. Detailed Answers Sheet
        const detailedAnswersData = [
            ['Detailed Student Answers', '', '', '', '', ''],
            ['Student Name', 'Question #', 'Question Text', 'Student Answer', 'Correct Answer', 'Result']
        ];

        results.forEach(result => {
            if (result.answers) {
                result.answers.forEach((answer, index) => {
                    const question = quiz.questions[index];
                    if (question) {
                        detailedAnswersData.push([
                            result.student?.username || 'Unknown',
                            index + 1,
                            question.question.length > 30 ? question.question.substring(0, 30) + '...' : question.question,
                            answer.selectedAnswer || 'Not answered',
                            question.correctAnswer,
                            answer.isCorrect ? 'Correct' : 'Incorrect'
                        ]);
                    }
                });
            }
        });

        const detailedAnswersSheet = XLSX.utils.aoa_to_sheet(detailedAnswersData);
        
        // Style the detailed answers sheet
        detailedAnswersSheet['!cols'] = [
            { width: 20 },
            { width: 12 },
            { width: 35 },
            { width: 20 },
            { width: 20 },
            { width: 12 }
        ];

        XLSX.utils.book_append_sheet(workbook, detailedAnswersSheet, 'Detailed Answers');

        // 6. Instructions Sheet
        const instructionsData = [
            ['Quiz Analytics Report - Instructions', ''],
            ['', ''],
            ['This Excel report contains comprehensive analytics for the quiz:', quiz.title],
            ['', ''],
            ['Sheet Descriptions:', ''],
            ['1. Overview', 'Summary of quiz information and performance metrics'],
            ['2. Student Results', 'Individual student performance data'],
            ['3. Question Analysis', 'Question-wise success rates and common mistakes'],
            ['4. Score Distribution', 'Distribution of scores across different grade ranges'],
            ['5. Detailed Answers', 'Question-by-question student responses'],
            ['6. Instructions', 'This sheet with usage instructions'],
            ['', ''],
            ['Data Definitions:', ''],
            ['• Success Rate', 'Percentage of students who answered the question correctly'],
            ['• Time Taken', 'Time spent by student on the quiz in minutes'],
            ['• Score Distribution', 'Number and percentage of students in each score range'],
            ['• Common Wrong Answers', 'Most frequently selected incorrect options'],
            ['', ''],
            ['Usage Tips:', ''],
            ['• Use filters in Excel to analyze specific data subsets'],
            ['• Sort columns to identify top/bottom performers'],
            ['• Create pivot tables for advanced analysis'],
            ['• Use conditional formatting to highlight important metrics'],
            ['', ''],
            ['Report Generated by QuiznLearn System', ''],
            ['Generated on', new Date().toLocaleString()]
        ];

        const instructionsSheet = XLSX.utils.aoa_to_sheet(instructionsData);
        
        // Style the instructions sheet
        instructionsSheet['!cols'] = [
            { width: 30 },
            { width: 50 }
        ];

        XLSX.utils.book_append_sheet(workbook, instructionsSheet, 'Instructions');

        // Generate Excel file buffer
        const excelBuffer = XLSX.write(workbook, { 
            type: 'buffer', 
            bookType: 'xlsx',
            compression: true
        });

        return excelBuffer;

    } catch (error) {
        console.error('Error generating Excel report:', error);
        throw new Error('Failed to generate Excel report');
    }
};

/**
 * Generate simple quiz results Excel file
 * @param {Object} quiz - Quiz object
 * @param {Array} results - Quiz results
 * @returns {Buffer} Excel file buffer
 */
const generateSimpleQuizExcel = (quiz, results) => {
    try {
        const workbook = XLSX.utils.book_new();

        const data = [
            ['Quiz Results Report', ''],
            ['Quiz:', quiz.title],
            ['Code:', quiz.code],
            ['Generated:', new Date().toLocaleString()],
            ['', ''],
            ['Student Name', 'Email', 'Score (%)', 'Marks', 'Time (min)', 'Date']
        ];

        results.forEach(result => {
            const timeTaken = result.timeTaken ? Math.round(result.timeTaken / 60) : 0;
            data.push([
                result.student?.username || 'Unknown',
                result.student?.email || 'N/A',
                result.percentage || 0,
                `${result.earnedMarks || 0}/${result.totalMarks || 0}`,
                timeTaken,
                new Date(result.completedAt || result.createdAt).toLocaleDateString()
            ]);
        });

        const worksheet = XLSX.utils.aoa_to_sheet(data);
        worksheet['!cols'] = [
            { width: 20 },
            { width: 25 },
            { width: 12 },
            { width: 15 },
            { width: 12 },
            { width: 15 }
        ];

        XLSX.utils.book_append_sheet(workbook, worksheet, 'Quiz Results');

        return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    } catch (error) {
        console.error('Error generating simple Excel report:', error);
        throw new Error('Failed to generate Excel report');
    }
};

module.exports = {
    generateQuizAnalyticsExcel,
    generateSimpleQuizExcel
};

