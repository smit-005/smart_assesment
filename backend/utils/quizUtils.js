// Generate random 6-digit quiz code
const generateQuizCode = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Check if quiz is currently active (between startTime and endTime)
const isQuizActive = (quiz) => {
    if (!quiz.startTime || !quiz.endTime) return false;
    
    const now = new Date();
    return now >= quiz.startTime && now <= quiz.endTime;
};

// Calculate quiz end time based on start time and duration
const calculateEndTime = (startTime, durationMinutes) => {
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + durationMinutes);
    return endTime;
};

// Validate quiz code format (6 digits)
const validateQuizCode = (code) => {
    return /^\d{6}$/.test(code);
};

module.exports = {
    generateQuizCode,
    isQuizActive,
    calculateEndTime,
    validateQuizCode
};
