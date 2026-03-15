const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

// ==========================================
// CONFIGURATION & CONSTANTS
// ==========================================

const PDF_CONFIG = {
   size: 'A4',
   margins: {
      top: 60,
      bottom: 60,
      left: 50,
      right: 50
   },
   colors: {
      primary: '#000000',
      secondary: '#333333',
      muted: '#666666',
      light: '#999999',
      background: '#f8f9fa',
      white: '#ffffff',
      accent: '#e9ecef'
   },
   fonts: {
      title: { family: 'Helvetica-Bold', size: 20 },
      subtitle: { family: 'Helvetica', size: 14 },
      heading: { family: 'Helvetica-Bold', size: 12 },
      body: { family: 'Helvetica', size: 11 },
      small: { family: 'Helvetica', size: 9 },
      caption: { family: 'Helvetica', size: 8 }
   },
   spacing: {
      section: 25,
      paragraph: 15,
      line: 8,
      small: 5
   }
};

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

/**
 * Convert image to base64 with improved error handling
 * @param {string} imagePath - Path or URL to image
 * @returns {Promise<string|null>} Base64 encoded image or null
 */
const imageToBase64 = async (imagePath) => {
   try {
      if (!imagePath) return null;

      // Clean and trim the image path
      const cleanImagePath = imagePath.toString().trim();

      if (cleanImagePath.startsWith('data:')) {
         // Handle data URLs (base64 images)
         return cleanImagePath.split(',')[1];
      }

      let buffer;

      if (cleanImagePath.startsWith('http')) {
         // Handle URL images with timeout
         const response = await axios.get(cleanImagePath, {
            responseType: 'arraybuffer',
            timeout: 10000,
            headers: {
               'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
         });
         buffer = Buffer.from(response.data, 'binary');
      } else {
         // Handle local file images
         const fullPath = path.resolve(cleanImagePath);
         if (!fs.existsSync(fullPath)) {
            console.warn('Image file not found:', fullPath);
            return null;
         }
         buffer = fs.readFileSync(fullPath);
      }

      // Basic image format check
      if (buffer.length < 4) {
         console.warn('Image buffer too small');
         return null;
      }

      // Check if it's a supported format (PDFKit supports JPEG, PNG, GIF)
      const header = buffer.toString('hex', 0, 4);
      const isJPEG = header.startsWith('ffd8');
      const isPNG = header.startsWith('89504e47');
      const isGIF = header.startsWith('47494638');

      if (!isJPEG && !isPNG && !isGIF) {
         console.warn('Unsupported image format:', header);
         return null;
      }

      return buffer.toString('base64');
   } catch (error) {
      console.warn(`Failed to load image: ${imagePath}`, error.message);
      return null;
   }
};

/**
 * Debug function to log image loading issues
 * @param {string} imagePath - The image path being processed
 * @param {Object} question - The question object for context
 */
const debugImageLoading = (imagePath, question) => {
   console.log('Image loading debug:');
   console.log('Image path:', imagePath);
   console.log('Question text:', question?.question);
   console.log('Question type:', question?.question_type);

   if (imagePath) {
      if (imagePath.startsWith('http')) {
         console.log('Image type: URL');
      } else if (imagePath.startsWith('data:')) {
         console.log('Image type: Base64 data URL');
      } else {
         console.log('Image type: Local file');
         const resolvedPath = path.resolve(imagePath);
         console.log('Resolved path:', resolvedPath);
         console.log('File exists:', fs.existsSync(resolvedPath));
      }
   } else {
      console.log('No image path provided');
   }
};

/**
 * Apply consistent font styling
 * @param {PDFDocument} doc - PDF document instance
 * @param {string} type - Font type from PDF_CONFIG.fonts
 * @param {string} color - Color from PDF_CONFIG.colors (optional)
 */
const applyFont = (doc, type, color = 'primary') => {
   const font = PDF_CONFIG.fonts[type];
   const colorValue = PDF_CONFIG.colors[color];

   if (!font) throw new Error(`Font type '${type}' not found in configuration`);

   doc.font(font.family).fontSize(font.size).fillColor(colorValue);
   return doc;
};

/**
 * Check if content will fit on current page, add new page if needed
 * @param {PDFDocument} doc - PDF document instance
 * @param {number} requiredHeight - Height needed for content
 * @param {number} bottomMargin - Bottom margin buffer
 */
const checkPageBreak = (doc, requiredHeight = 100, bottomMargin = 80) => {
   if (doc.y + requiredHeight > doc.page.height - bottomMargin) {
      doc.addPage();
      return true;
   }
   return false;
};

/**
 * Draw a clean horizontal separator line
 * @param {PDFDocument} doc - PDF document instance
 * @param {number} yOffset - Vertical offset from current position
 */
const drawSeparator = (doc, yOffset = 10) => {
   const currentY = doc.y + yOffset;
   doc.moveTo(PDF_CONFIG.margins.left, currentY)
      .lineTo(doc.page.width - PDF_CONFIG.margins.right, currentY)
      .stroke(PDF_CONFIG.colors.light);
   doc.y = currentY + 5;
};

// ==========================================
// HEADER & FOOTER FUNCTIONS
// ==========================================

/**
 * Create professional document header
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} quiz - Quiz object
 * @param {string} documentType - Type of document (Answer Key/Analytics)
 */
const createHeader = (doc, quiz, documentType = 'Answer Key') => {
   const headerHeight = 80;

   // Header background
   doc.rect(0, 0, doc.page.width, headerHeight)
      .fill(PDF_CONFIG.colors.background)
      .stroke(PDF_CONFIG.colors.light);

   // Brand name
   applyFont(doc, 'title')
      .text('QuiznLearn', PDF_CONFIG.margins.left, 20);

   // Document title - centered
   applyFont(doc, 'subtitle', 'secondary')
      .text(`${quiz.title} - ${documentType}`, 0, 45, {
         width: doc.page.width,
         align: 'center'
      });

   // Reset position below header
   doc.y = headerHeight + PDF_CONFIG.spacing.section;
};

/**
 * Create document footer with page numbers
 * @param {PDFDocument} doc - PDF document instance
 */
const createFooter = (doc) => {
   const footerY = doc.page.height - 40;

   // Footer separator line
   doc.moveTo(PDF_CONFIG.margins.left, footerY - 10)
      .lineTo(doc.page.width - PDF_CONFIG.margins.right, footerY - 10)
      .stroke(PDF_CONFIG.colors.light);

   // Footer text
   applyFont(doc, 'caption', 'muted')
      .text(`Generated on ${new Date().toLocaleString()}`, 0, footerY, {
         width: doc.page.width,
         align: 'center'
      })
      .text(`Page ${doc.page.number}`, 0, footerY + 12, {
         width: doc.page.width,
         align: 'center'
      });
};

// ==========================================
// QUIZ INFORMATION SECTION
// ==========================================

/**
 * Create quiz information table with clean styling
 * @param {PDFDocument} doc - PDF document instance
 * @param {Object} quiz - Quiz object
 */
const createQuizInfoTable = (doc, quiz) => {
   // Centered and underlined heading
   applyFont(doc, 'heading')
      .text('Quiz Information', PDF_CONFIG.margins.left, doc.y, {
         width: doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right),
         align: 'center',
         underline: true
      });

   doc.y += PDF_CONFIG.spacing.paragraph;

   const tableData = [
      ['Total Questions', quiz.questions.length.toString()],
      ['Duration', `${quiz.duration || 'Not specified'} minutes`],
      ['Quiz Code', quiz.code || 'N/A'],
      ['Created Date', new Date(quiz.createdAt || Date.now()).toLocaleDateString()],
      ['Total Marks', quiz.questions.reduce((sum, q) => sum + (q.marks || 1), 0).toString()]
   ];

   const rowHeight = 25;
   const tableWidth = doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right);

   tableData.forEach((row, index) => {
      const isEven = index % 2 === 0;
      const rowY = doc.y;

      // Row background
      doc.rect(PDF_CONFIG.margins.left, rowY, tableWidth, rowHeight)
         .fill(isEven ? PDF_CONFIG.colors.white : PDF_CONFIG.colors.accent)
         .stroke(PDF_CONFIG.colors.light);

      // Label (left column)
      applyFont(doc, 'body', 'secondary')
         .text(row[0], PDF_CONFIG.margins.left + 10, rowY + 8);

      // Value (right column)
      applyFont(doc, 'body', 'muted')
         .text(row[1], PDF_CONFIG.margins.left + 180, rowY + 8);

      doc.y = rowY + rowHeight;
   });

   doc.y += PDF_CONFIG.spacing.section;
};

// ==========================================
// QUESTION RENDERING FUNCTIONS
// ==========================================

/**
 * Render question header with consistent styling
 * @param {PDFDocument} doc - PDF document instance
 * @param {number} questionIndex - Zero-based question index
 * @param {Object} question - Question object
 */
const renderQuestionHeader = (doc, questionIndex, question) => {
   checkPageBreak(doc, 120); // Ensure space for question header + some content

   const headerHeight = 35;
   const questionNum = questionIndex + 1;

   // Question number background
   doc.rect(PDF_CONFIG.margins.left, doc.y, doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right), headerHeight)
      .fill(PDF_CONFIG.colors.primary)
      .stroke(PDF_CONFIG.colors.primary);

   // Question number
   applyFont(doc, 'heading', 'white')
      .text(`Question ${questionNum}`, PDF_CONFIG.margins.left + 15, doc.y + 12);

   // Question type and marks (right side)
   const questionType = question.question_type || 'Multiple Choice';
   const marks = question.marks || 1;

   applyFont(doc, 'small', 'white')
      .text(`${questionType} | ${marks} Mark${marks > 1 ? 's' : ''}`,
         doc.page.width - 150, doc.y + 12);

   doc.y += headerHeight + PDF_CONFIG.spacing.paragraph;
};

/**
 * Render question text with proper formatting
 * @param {PDFDocument} doc - PDF document instance
 * @param {string} questionText - The question text
 */
const renderQuestionText = (doc, questionText) => {
   applyFont(doc, 'body')
      .text(questionText, PDF_CONFIG.margins.left, doc.y, {
         width: doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right),
         lineGap: 3
      });

   doc.y += PDF_CONFIG.spacing.paragraph;
};

/**
 * Render question image if available
 * @param {PDFDocument} doc - PDF document instance
 * @param {string} imageUrl - Image URL or path
 * @param {Object} question - Question object for debugging
 */
const renderQuestionImage = async (doc, imageUrl, question) => {
   if (!imageUrl) return;

   // Debug output to understand what's happening
   debugImageLoading(imageUrl, question);

   try {
      const base64Image = await imageToBase64(imageUrl);

      if (base64Image) {
         checkPageBreak(doc, 250); // Ensure space for image

         const imageBuffer = Buffer.from(base64Image, 'base64');
         const maxWidth = 350;
         const maxHeight = 200;

         // Center the image
         const xPos = (doc.page.width - maxWidth) / 2;

         doc.image(imageBuffer, xPos, doc.y, {
            width: maxWidth,
            height: maxHeight,
            fit: [maxWidth, maxHeight]
         });

         doc.y += maxHeight + PDF_CONFIG.spacing.paragraph;
      } else {
         // Placeholder for failed image loads
         applyFont(doc, 'small', 'muted')
            .text('[Image could not be loaded]', PDF_CONFIG.margins.left, doc.y, {
               align: 'center',
               width: doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right)
            });
         doc.y += PDF_CONFIG.spacing.line;
      }
   } catch (error) {
      console.warn('Failed to render image:', error.message);

      applyFont(doc, 'small', 'muted')
         .text('[Image could not be displayed]', PDF_CONFIG.margins.left, doc.y, {
            align: 'center',
            width: doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right)
         });
      doc.y += PDF_CONFIG.spacing.line;
   }
};

/**
 * Render multiple choice options with highlighting for correct answer
 * @param {PDFDocument} doc - PDF document instance
 * @param {Array} options - Array of option texts
 * @param {string} correctAnswer - The correct answer text
 */
const renderMultipleChoiceOptions = (doc, options, correctAnswer) => {
   if (!options || !Array.isArray(options) || options.length === 0) {
      return;
   }

   applyFont(doc, 'body', 'secondary')
      .text('Options:', PDF_CONFIG.margins.left, doc.y);

   doc.y += PDF_CONFIG.spacing.line;

   options.forEach((option, index) => {
      if (!option) return; // Skip empty options

      const optionLabel = String.fromCharCode(65 + index); // A, B, C, D...
      const isCorrect = option.toString().trim().toLowerCase() === correctAnswer?.toString().trim().toLowerCase();

      checkPageBreak(doc, 30);

      const optionY = doc.y;
      const optionHeight = 25;
      const indent = 20;

      // Option background (highlight correct answer)
      if (isCorrect) {
         doc.rect(PDF_CONFIG.margins.left + indent, optionY,
            doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right + indent),
            optionHeight)
            .fill(PDF_CONFIG.colors.primary)
            .stroke(PDF_CONFIG.colors.primary);

         // Correct answer text
         applyFont(doc, 'body', 'white')
            .text(`${optionLabel}. ${option}`, PDF_CONFIG.margins.left + indent + 10, optionY + 8);

         // Checkmark
         applyFont(doc, 'small', 'white')
            .text('✓', doc.page.width - 80, optionY + 8);
      } else {
         // Regular option
         doc.rect(PDF_CONFIG.margins.left + indent, optionY,
            doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right + indent),
            optionHeight)
            .fill(PDF_CONFIG.colors.white)
            .stroke(PDF_CONFIG.colors.light);

         applyFont(doc, 'body')
            .text(`${optionLabel}. ${option}`, PDF_CONFIG.margins.left + indent + 10, optionY + 8);
      }

      doc.y = optionY + optionHeight + 2;
   });

   doc.y += PDF_CONFIG.spacing.line;
};

/**
 * Render correct answer section
 * @param {PDFDocument} doc - PDF document instance
 * @param {string} correctAnswer - The correct answer
 * @param {string} explanation - Optional explanation
 */
const renderCorrectAnswer = (doc, correctAnswer, explanation) => {
   // Correct answer box
   const answerBoxY = doc.y;
   const answerBoxHeight = 30;

   doc.rect(PDF_CONFIG.margins.left, answerBoxY,
      doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right),
      answerBoxHeight)
      .fill(PDF_CONFIG.colors.accent)
      .stroke(PDF_CONFIG.colors.light);

   applyFont(doc, 'body', 'secondary')
      .text('Correct Answer:', PDF_CONFIG.margins.left + 10, answerBoxY + 8);

   applyFont(doc, 'heading')
      .text(correctAnswer || 'Not specified', PDF_CONFIG.margins.left + 120, answerBoxY + 8);

   doc.y = answerBoxY + answerBoxHeight + PDF_CONFIG.spacing.line;

   // Explanation if provided
   if (explanation && explanation.trim()) {
      applyFont(doc, 'body', 'secondary')
         .text('Explanation:', PDF_CONFIG.margins.left, doc.y);

      doc.y += PDF_CONFIG.spacing.line;

      applyFont(doc, 'body', 'muted')
         .text(explanation, PDF_CONFIG.margins.left + 10, doc.y, {
            width: doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right + 10),
            lineGap: 2
         });

      doc.y += PDF_CONFIG.spacing.paragraph;
   }
};

// ==========================================
// MAIN GENERATION FUNCTIONS
// ==========================================

/**
 * Generate clean, professional quiz answer key PDF
 * @param {Object} quiz - Quiz object with questions and metadata
 * @returns {Promise<Buffer>} PDF buffer
 */
const generateQuizAnswerKey = (quiz) => {
   return new Promise(async (resolve, reject) => {
      try {
         // Validate input
         if (!quiz || !quiz.questions || !Array.isArray(quiz.questions)) {
            throw new Error('Invalid quiz data: missing questions array');
         }

         const doc = new PDFDocument({
            size: PDF_CONFIG.size,
            margin: PDF_CONFIG.margins.top,
            info: {
               Title: `${quiz.title || 'Quiz'} - Answer Key`,
               Author: 'QuiznLearn',
               Subject: 'Quiz Answer Key',
               Keywords: 'quiz, answers, education',
               Creator: 'QuiznLearn System',
               Producer: 'PDFKit'
            }
         });

         // Collect PDF chunks
         const chunks = [];
         doc.on('data', chunk => chunks.push(chunk));
         doc.on('end', () => resolve(Buffer.concat(chunks)));

         // Create document header
         createHeader(doc, quiz, 'Answer Key');

         // Quiz information table
         createQuizInfoTable(doc, quiz);

         // Questions section header
         drawSeparator(doc);
         applyFont(doc, 'heading')
            .text('Questions & Solutions', PDF_CONFIG.margins.left, doc.y, { underline: true });

         doc.y += PDF_CONFIG.spacing.section;

         // Process each question
         for (let index = 0; index < quiz.questions.length; index++) {
            const question = quiz.questions[index];

            if (!question) {
               console.warn(`Question ${index + 1} is null or undefined, skipping...`);
               continue;
            }

            // Render question components
            renderQuestionHeader(doc, index, question);

            if (question.question) {
               renderQuestionText(doc, question.question);
            }

            // Render image if present
            if (question.image) {
               await renderQuestionImage(doc, question.image, question);
            }

            // Render options for multiple choice questions
            if (question.options && Array.isArray(question.options)) {
               renderMultipleChoiceOptions(doc, question.options, question.correctAnswer);
            } else if (question.question_type === 'SHORT_ANSWER') {
               applyFont(doc, 'body', 'muted')
                  .text('Answer Format: Short text response expected',
                     PDF_CONFIG.margins.left + 15, doc.y);
               doc.y += PDF_CONFIG.spacing.paragraph;
            }

            // Render correct answer and explanation
            renderCorrectAnswer(doc, question.correctAnswer, question.explanation);

            // Add consistent spacing between questions
            doc.y += PDF_CONFIG.spacing.section;

            // Add separator line between questions (except for last question)
            if (index < quiz.questions.length - 1) {
               drawSeparator(doc, 5);
               doc.y += PDF_CONFIG.spacing.line;
            }
         }

         // Add footer to each page
         const range = doc.bufferedPageRange();
         for (let i = range.start; i < range.start + range.count; i++) {
            doc.switchToPage(i);
            createFooter(doc);
         }

         doc.end();

      } catch (error) {
         console.error('Error generating quiz answer key:', error);
         reject(error);
      }
   });
};

/**
 * Generate comprehensive quiz analytics report
 * @param {Object} quiz - Quiz object
 * @param {Array} results - Quiz results array
 * @param {Object} statistics - Quiz statistics
 * @returns {Promise<Buffer>} PDF buffer
 */
const generateQuizAnalyticsReport = (quiz, results = [], statistics = {}) => {
   return new Promise(async (resolve, reject) => {
      try {
         // Validate input
         if (!quiz) {
            throw new Error('Invalid quiz data provided');
         }

         const doc = new PDFDocument({
            size: PDF_CONFIG.size,
            margin: PDF_CONFIG.margins.top,
            info: {
               Title: `${quiz.title || 'Quiz'} - Analytics Report`,
               Author: 'QuiznLearn',
               Subject: 'Quiz Analytics Report',
               Keywords: 'quiz, analytics, report, education',
               Creator: 'QuiznLearn Analytics System',
               Producer: 'PDFKit'
            }
         });

         const chunks = [];
         doc.on('data', chunk => chunks.push(chunk));
         doc.on('end', () => resolve(Buffer.concat(chunks)));

         // Create document header
         createHeader(doc, quiz, 'Analytics Report');

         // Quiz overview with safe data handling
         const safeResults = Array.isArray(results) ? results : [];
         const safeStatistics = statistics || {};

         applyFont(doc, 'heading')
            .text('Quiz Overview', { underline: true });

         doc.y += PDF_CONFIG.spacing.paragraph;

         // Calculate statistics safely
         const totalAttempts = safeResults.length;
         const scores = safeResults.map(r => r.percentage || 0);
         const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
         const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
         const minScore = scores.length > 0 ? Math.min(...scores) : 0;

         const overviewData = [
            ['Quiz Title', quiz.title || 'Untitled Quiz'],
            ['Quiz Code', quiz.code || 'N/A'],
            ['Total Questions', (quiz.questions || []).length.toString()],
            ['Duration', `${quiz.duration || 'Not specified'} minutes`],
            ['Total Attempts', totalAttempts.toString()],
            ['Average Score', `${avgScore.toFixed(1)}%`],
            ['Highest Score', `${maxScore.toFixed(1)}%`],
            ['Lowest Score', `${minScore.toFixed(1)}%`],
            ['Created Date', new Date(quiz.createdAt || Date.now()).toLocaleDateString()]
         ];

         // Render overview table
         const rowHeight = 25;
         const tableWidth = doc.page.width - (PDF_CONFIG.margins.left + PDF_CONFIG.margins.right);

         overviewData.forEach((row, index) => {
            const isEven = index % 2 === 0;
            const rowY = doc.y;

            doc.rect(PDF_CONFIG.margins.left, rowY, tableWidth, rowHeight)
               .fill(isEven ? PDF_CONFIG.colors.white : PDF_CONFIG.colors.accent)
               .stroke(PDF_CONFIG.colors.light);

            applyFont(doc, 'body', 'secondary')
               .text(row[0], PDF_CONFIG.margins.left + 10, rowY + 8);

            applyFont(doc, 'body', 'muted')
               .text(row[1], PDF_CONFIG.margins.left + 200, rowY + 8);

            doc.y = rowY + rowHeight;
         });

         // Add more analytics sections here if needed...

         // Add footer
         const range = doc.bufferedPageRange();
         for (let i = range.start; i < range.start + range.count; i++) {
            doc.switchToPage(i);
            createFooter(doc);
         }

         doc.end();

      } catch (error) {
         console.error('Error generating analytics report:', error);
         reject(error);
      }
   });
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
   generateQuizAnswerKey,
   generateQuizAnalyticsReport,
   // Export utility functions for testing
   imageToBase64,
   PDF_CONFIG
};