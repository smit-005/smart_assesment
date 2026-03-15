class CreateQuiz {
    constructor() {
        this.currentQuizId = null;
        this.questionCounter = 0;
        this.init();
    }

    init() {
        this.checkAuth();
        this.bindEvents();
        this.toggleAutoMode();
        this.addInitialQuestion();
    }

    checkAuth() {
        const teacherToken = localStorage.getItem('teacherToken');
        if (!teacherToken) {
            window.location.href = '/login';
            return;
        }
    }

    bindEvents() {
        // Method selection buttons
        document.querySelectorAll('.select-method-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const method = e.target.dataset.method;
                this.showQuizForm(method);
            });
        });

        // Back to options buttons
        document.getElementById('backToOptions').addEventListener('click', () => {
            this.showOptions();
        });

        document.getElementById('backToOptionsAuto').addEventListener('click', () => {
            this.showOptions();
        });

        // Add question button
        document.getElementById('addQuestionBtn').addEventListener('click', () => {
            this.addQuestion();
        });

        // Manual quiz form submission
        document.getElementById('manualQuizFormElement').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createManualQuiz();
        });

        // Auto quiz form submission
        document.getElementById('autoQuizFormElement').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createAutoQuiz();
        });
        // Toggle auto modes
        document.querySelectorAll('input[name="autoMode"]').forEach(r => {
            r.addEventListener('change', () => this.toggleAutoMode());
        });

        // Modal close buttons
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', () => {
                this.closeModal('quizCodeModal');
                this.closeModal('previewModal');
            });
        });

        // Start quiz button
        document.getElementById('startQuizNowBtn').addEventListener('click', () => {
            this.startQuiz();
        });

        // Copy code button
        document.getElementById('copyCodeBtn').addEventListener('click', () => {
            this.copyQuizCode();
        });

        // Preview button
        document.getElementById('previewQuizBtn').addEventListener('click', () => {
            this.previewQuiz();
        });

        // Validate file button
        document.getElementById('validateFileBtn').addEventListener('click', () => {
            this.validateExcelFile();
        });

        // Download template button
        document.getElementById('downloadTemplateBtn').addEventListener('click', () => {
            this.downloadExcelTemplate();
        });

        // Download answers button
        document.getElementById('downloadAnswersBtn').addEventListener('click', () => {
            this.downloadQuizAnswers();
        });

        // Add event listener for question type changes
        document.addEventListener('change', (e) => {
            if (e.target.name && e.target.name.startsWith('qtype')) {
                const questionNum = parseInt(e.target.name.replace('qtype', ''));
                this.onTypeChange(questionNum, e.target.value);
            }
        });

        // Close modals when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal('quizCodeModal');
                this.closeModal('previewModal');
            }
        });
    }


    showOptions() {
        document.querySelector('.creation-options').style.display = 'flex';
        document.getElementById('manualQuizForm').style.display = 'none';
        document.getElementById('autoQuizForm').style.display = 'none';
    }

    addQuestion() {
        this.questionCounter++;
        const questionsContainer = document.getElementById('questionsContainer');

        const questionDiv = document.createElement('div');
        questionDiv.className = 'question-item';
        questionDiv.dataset.questionNumber = this.questionCounter;
        questionDiv.innerHTML = `
            <div class="question-header">
                <h4>Question ${this.questionCounter}</h4>
                <button type="button" class="remove-question" onclick="this.closest('.question-item').remove()">×</button>
            </div>
            <div class="form-row">
                <div class="form-group">
                    <label>Type *</label>
                    <select name="qtype${this.questionCounter}" required>
                        <option value="MCQ">MCQ</option>
                        <option value="TRUE_FALSE">True/False</option>
                        <option value="FILL_BLANK">Fill in the Blanks</option>
                        <option value="IMAGE_BASED">Image-based</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label for="question${this.questionCounter}">Question Text *</label>
                <textarea id="question${this.questionCounter}" name="question${this.questionCounter}" required></textarea>
            </div>
            <div class="form-group">
                <label for="questionMarks${this.questionCounter}">Marks *</label>
                <input type="number" id="questionMarks${this.questionCounter}" name="questionMarks${this.questionCounter}" value="1" min="1" max="10" required>
                <small>Default: 1 mark per question</small>
            </div>
            <div class="form-group question-image-container" style="display: none;">
                <label for="questionImage${this.questionCounter}">Question Image *</label>
                <input type="file" id="questionImage${this.questionCounter}" name="questionImage${this.questionCounter}" accept="image/*">
            </div>
            <div class="options-container">
                ${this.generateOptionsHTML(this.questionCounter, 'MCQ')}
            </div>
            <div class="short-answer-container" style="display: none;">
                <div class="form-group">
                    <label for="answer${this.questionCounter}">Correct Answer *</label>
                    <input type="text" id="answer${this.questionCounter}" name="answer${this.questionCounter}">
                </div>
            </div>
        `;

        questionsContainer.appendChild(questionDiv);
    }

    setSectionDisabled(sectionId, disabled) {
        const section = document.getElementById(sectionId);
        if (!section) return;

        // Show/hide section visually
        section.style.display = disabled ? 'none' : 'block';

        // Disable inputs and toggle required safely
        section.querySelectorAll('input, select, textarea').forEach(el => {
            // store whether it had required so we can restore it later
            if (disabled) {
                if (el.hasAttribute('required')) {
                    el.dataset._wasRequired = 'true';
                    el.removeAttribute('required');
                } else {
                    el.dataset._wasRequired = 'false';
                }
                el.disabled = true;
            } else {
                el.disabled = false;
                if (el.dataset._wasRequired === 'true') {
                    el.setAttribute('required', 'true');
                }
                delete el.dataset._wasRequired;
            }
        });
    }


    generateOptionsHTML(questionNum, type) {
        switch (type) {
            case 'TRUE_FALSE':
                return `
                    <h5>Options *</h5>
                    <div class="option-item">
                        <input type="radio" name="correct${questionNum}" value="0" required>
                        <input type="text" name="option${questionNum}_0" value="True" readonly>
                    </div>
                    <div class="option-item">
                        <input type="radio" name="correct${questionNum}" value="1" required>
                        <input type="text" name="option${questionNum}_1" value="False" readonly>
                    </div>
                `;

            case 'SHORT_ANSWER':
                return `<h5>This question type requires a text answer</h5>`;

            case 'FILL_BLANK':
            case 'MCQ':
            case 'IMAGE_BASED':
            default:
                return `
                    <h5>Options *</h5>
                    <div class="option-item">
                        <input type="radio" name="correct${questionNum}" value="0" required>
                        <input type="text" name="option${questionNum}_0" placeholder="Option 1" required>
                        <button type="button" class="remove-option" onclick="this.closest('.option-item').remove()">×</button>
                    </div>
                    <div class="option-item">
                        <input type="radio" name="correct${questionNum}" value="1" required>
                        <input type="text" name="option${questionNum}_1" placeholder="Option 2" required>
                        <button type="button" class="remove-option" onclick="this.closest('.option-item').remove()">×</button>
                    </div>
                    <button type="button" class="btn btn-secondary add-option-btn" onclick="createQuiz.addOption(${questionNum})">+ Add Option</button>
                `;
        }
    }

    onTypeChange(questionNum, type) {
        const questionDiv = document.querySelector(`.question-item[data-question-number="${questionNum}"]`);
        const optionsContainer = questionDiv.querySelector('.options-container');
        const shortAnswerContainer = questionDiv.querySelector('.short-answer-container');
        const imageContainer = questionDiv.querySelector('.question-image-container');

        // Update options based on type
        optionsContainer.innerHTML = this.generateOptionsHTML(questionNum, type);

        // Show/hide short answer field
        if (type === 'SHORT_ANSWER') {
            shortAnswerContainer.style.display = 'block';
            // Add required attribute to answer field
            const answerInput = shortAnswerContainer.querySelector('input');
            if (answerInput) {
                answerInput.setAttribute('required', 'true');
            }
        } else {
            shortAnswerContainer.style.display = 'none';
            const answerInput = shortAnswerContainer.querySelector('input');
            if (answerInput) {
                answerInput.removeAttribute('required');
            }
        }

        // Show/hide image upload for image-based questions
        if (type === 'IMAGE_BASED') {
            imageContainer.style.display = 'block';
            const imageInput = imageContainer.querySelector('input');
            if (imageInput) {
                imageInput.setAttribute('required', 'true');
            }
        } else {
            imageContainer.style.display = 'none';
            const imageInput = imageContainer.querySelector('input');
            if (imageInput) {
                imageInput.removeAttribute('required');
            }
        }
    }


    addOption(questionNum) {
        const questionDiv = document.querySelector(`.question-item[data-question-number="${questionNum}"]`);
        const optionsContainer = questionDiv.querySelector('.options-container');
        const optionCount = questionDiv.querySelectorAll('.option-item').length;

        const optionDiv = document.createElement('div');
        optionDiv.className = 'option-item';
        optionDiv.innerHTML = `
            <input type="radio" name="correct${questionNum}" value="${optionCount}" required>
            <input type="text" name="option${questionNum}_${optionCount}" placeholder="Option ${optionCount + 1}" required>
            <button type="button" class="remove-option" onclick="this.closest('.option-item').remove()">×</button>
        `;

        optionsContainer.insertBefore(optionDiv, optionsContainer.querySelector('.add-option-btn'));
    }

    addInitialQuestion() {
        this.addQuestion();
    }

    async createManualQuiz() {
        const form = document.getElementById('manualQuizFormElement');
        const formData = new FormData(form);

        // Show loading state
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Creating Quiz...';
        submitBtn.disabled = true;

        try {
            // Validate form
            if (!this.validateManualQuizForm(formData)) {
                return;
            }

            // Process images and prepare quiz data
            const quizData = await this.prepareQuizDataWithImages(formData);

            const response = await fetch('/api/quiz/manual', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('teacherToken')}`
                },
                body: JSON.stringify(quizData)
            });

            let result;
            try {
                result = await response.json();
            } catch (jsonError) {
                console.error('JSON parsing error:', jsonError);
                this.showValidationError('Server returned invalid response. Please try again.');
                return;
            }

            if (response.ok) {
                this.currentQuizId = result.quizId;
                this.showSuccessMessage('Quiz created successfully!');
                this.showQuizCodeModal(result.code);
                form.reset();
                this.resetQuestions();
            } else {
                this.showValidationError('Error: ' + result.message);
            }
        } catch (error) {
            console.error('Create quiz error:', error);
            this.showValidationError('Failed to create quiz. Please check your connection and try again.');
        } finally {
            // Reset button state
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    }

    showSuccessMessage(message) {
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message';
        successDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #10b981;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            max-width: 400px;
            font-weight: 500;
        `;
        successDiv.textContent = message;
        
        document.body.appendChild(successDiv);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            if (successDiv.parentNode) {
                successDiv.parentNode.removeChild(successDiv);
            }
        }, 3000);
    }

    async createAutoQuiz() {
     const form = document.getElementById('autoQuizFormElement');
    const formData = new FormData(form);

    // Determine mode: prefer form value, otherwise infer from DOM visibility
    let mode = formData.get('autoMode');
    if (!mode) {
        mode = document.getElementById('autoBankSection')?.style.display !== 'none' ? 'bank' : 'upload';
    }

    if (mode === 'bank') {
        const title = formData.get('title');
        const duration = parseInt(formData.get('duration'), 10);
        const questionCount = parseInt(formData.get('bankQuestionCount') || '', 10);

        if (!title || !duration || isNaN(questionCount) || questionCount < 1) {
            alert('Please fill title, duration and number of questions.');
            return;
        }
        const payload = {
            title,
            duration,
            questionCount,
            category: formData.get('category') || undefined,
            difficulty: formData.get('difficulty') || undefined
        };

            try {
                const response = await fetch('/api/quiz/auto/generate', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('teacherToken')}`
                    },
                    body: JSON.stringify(payload)
                });
                const result = await response.json();
                if (response.ok) {
                    this.currentQuizId = result.quizId;
                    this.showQuizCodeModal(result.code);
                    form.reset();
                } else {
                    alert('Error: ' + result.message);
                }
            } catch (err) {
                console.error(err);
                alert('Failed to auto-generate quiz.');
            }
        } else {
            const file = document.getElementById('uploadFile').files[0];
            const questionCount = parseInt(formData.get('uploadQuestionCount'));
            if (!file || !questionCount) {
                alert('Please select an Excel file and specify number of questions.');
                return;
            }

            // Validate file type
            const allowedExtensions = ['.xlsx', '.xls'];
            const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
            if (!allowedExtensions.includes(fileExtension)) {
                alert('Please select a valid Excel file (.xlsx or .xls)');
                return;
            }

            const uploadData = new FormData();
            uploadData.append('file', file);
            uploadData.append('title', formData.get('title'));
            uploadData.append('duration', formData.get('duration'));
            uploadData.append('questionCount', questionCount);
            try {
                const response = await fetch('/api/quiz/auto/upload', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${localStorage.getItem('teacherToken')}`
                    },
                    body: uploadData
                });
                const result = await response.json();
                if (response.ok) {
                    this.currentQuizId = result.quizId;
                    this.showQuizCodeModal(result.code);
                    form.reset();
                } else {
                    alert('Error: ' + result.message);
                }
            } catch (err) {
                console.error(err);
                alert('Failed to create quiz from Excel file.');
            }
        }
    }

    validateManualQuizForm(formData) {
        const title = formData.get('title');
        const durationRaw = formData.get('duration');
        const duration = Number(durationRaw);

        // Enhanced title validation
        if (!title || title.trim().length < 3) {
            this.showValidationError('Quiz title must be at least 3 characters long.');
            return false;
        }

        if (title.trim().length > 100) {
            this.showValidationError('Quiz title must be less than 100 characters.');
            return false;
        }

        // Enhanced duration validation
        if (!Number.isFinite(duration) || duration < 1 || duration > 180) {
            this.showValidationError('Duration must be between 1 and 180 minutes.');
            return false;
        }

        const questions = this.extractQuestions(formData);
        if (questions.length === 0) {
            this.showValidationError('At least one question is required.');
            return false;
        }

        if (questions.length > 50) {
            this.showValidationError('Maximum 50 questions allowed per quiz.');
            return false;
        }

        // Enhanced question validation
        for (let i = 0; i < questions.length; i++) {
            const question = questions[i];
            
            if (!question.question || question.question.trim().length < 5) {
                this.showValidationError(`Question ${i + 1}: Question text must be at least 5 characters long.`);
                return false;
            }

            if (question.question.trim().length > 500) {
                this.showValidationError(`Question ${i + 1}: Question text must be less than 500 characters.`);
                return false;
            }

            if (question.question_type === 'MCQ' || question.question_type === 'IMAGE_BASED') {
                if (!question.options || question.options.length < 2) {
                    this.showValidationError(`Question ${i + 1}: At least 2 options are required for MCQ/Image-based questions.`);
                    return false;
                }

                if (question.options.length > 6) {
                    this.showValidationError(`Question ${i + 1}: Maximum 6 options allowed.`);
                    return false;
                }

                // Check for empty options
                const emptyOptions = question.options.some(option => !option || option.trim().length === 0);
                if (emptyOptions) {
                    this.showValidationError(`Question ${i + 1}: All options must have text.`);
                    return false;
                }

                // Check for duplicate options
                const uniqueOptions = new Set(question.options.map(opt => opt.trim().toLowerCase()));
                if (uniqueOptions.size !== question.options.length) {
                    this.showValidationError(`Question ${i + 1}: Options must be unique.`);
                    return false;
                }

                if (!question.correctAnswer || question.correctAnswer.trim().length === 0) {
                    this.showValidationError(`Question ${i + 1}: Correct answer is required.`);
                    return false;
                }

                // Validate correct answer exists in options
                const correctAnswerExists = question.options.some(option => 
                    option.trim().toLowerCase() === question.correctAnswer.trim().toLowerCase()
                );
                if (!correctAnswerExists) {
                    this.showValidationError(`Question ${i + 1}: Correct answer must match one of the options.`);
                    return false;
                }
            } else if (question.question_type === 'SHORT_ANSWER') {
                if (!question.correctAnswer || question.correctAnswer.trim().length === 0) {
                    this.showValidationError(`Question ${i + 1}: Correct answer is required for short answer questions.`);
                    return false;
                }

                if (question.correctAnswer.trim().length > 200) {
                    this.showValidationError(`Question ${i + 1}: Correct answer must be less than 200 characters.`);
                    return false;
                }
            }

            // Validate marks
            if (question.marks && (question.marks < 1 || question.marks > 10)) {
                this.showValidationError(`Question ${i + 1}: Marks must be between 1 and 10.`);
                return false;
            }
        }

        return true;
    }

    showValidationError(message) {
        // Create a more user-friendly error display
        const errorDiv = document.createElement('div');
        errorDiv.className = 'validation-error';
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #ff4444;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            max-width: 400px;
            font-weight: 500;
        `;
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }


    validateAutoQuizForm(formData) { return true; }

    toggleAutoMode() {
        // If radios exist, use selected radio; otherwise infer from visibility
        const checked = document.querySelector('input[name="autoMode"]:checked');
        let mode = checked ? checked.value : null;

        if (!mode) {
            // fallback: choose the visible section (useful when radio is hidden)
            const bankSection = document.getElementById('autoBankSection');
            mode = bankSection && bankSection.style.display !== 'none' ? 'bank' : 'upload';
        }

        if (mode === 'bank') {
            this.setSectionDisabled('autoBankSection', false);
            this.setSectionDisabled('autoUploadSection', true);
        } else {
            this.setSectionDisabled('autoBankSection', true);
            this.setSectionDisabled('autoUploadSection', false);
        }
    }


    async prepareQuizDataWithImages(formData) {
        const questions = [];
        const questionNumbers = new Set();

        // Get all question numbers
        for (let [key, value] of formData.entries()) {
            if (key.startsWith('question') && key !== 'title' && key !== 'duration' && key !== 'description') {
                const questionNum = key.replace('question', '');
                // Handle both "question1" and "questionText1" format if exists
                const num = questionNum.replace('Text', '');
                questionNumbers.add(num);
            }
        }

        // Build questions array with image processing
        for (const questionNum of questionNumbers) {
            const question = formData.get(`question${questionNum}`);
            const qtype = formData.get(`qtype${questionNum}`) || 'MCQ';
            const marks = formData.get(`questionMarks${questionNum}`);

            if (question && marks !== null) {
                let correctAnswer = '';
                let options = [];
                let imageUrl = null;

                // Process image if it's an image-based question
                if (qtype === 'IMAGE_BASED') {
                    const imageFile = formData.get(`questionImage${questionNum}`);
                    if (imageFile && imageFile.size > 0) {
                        imageUrl = await this.uploadImage(imageFile);
                    }
                }

                if (qtype === 'SHORT_ANSWER') {
                    // For short answer, get the answer directly
                    correctAnswer = formData.get(`answer${questionNum}`) || '';
                } else {
                    // For other types, get the selected option
                    const correctIndex = formData.get(`correct${questionNum}`);

                    // Extract all options
                    let optionIndex = 0;
                    while (formData.get(`option${questionNum}_${optionIndex}`)) {
                        options.push(formData.get(`option${questionNum}_${optionIndex}`));
                        optionIndex++;
                    }

                    if (correctIndex !== null && options.length > 0) {
                        correctAnswer = options[parseInt(correctIndex)];
                    }
                }

                const questionData = {
                    question: question.trim(),
                    question_type: qtype,
                    options: qtype === 'SHORT_ANSWER' ? [] : options,
                    correctAnswer: correctAnswer,
                    marks: parseInt(marks),
                    image: imageUrl
                };

                questions.push(questionData);
            }
        }

        return {
            title: formData.get('title'),
            description: formData.get('description'),
            duration: parseInt(formData.get('duration')),
            questions: questions
        };
    }

    async uploadImage(imageFile) {
        try {
            const formData = new FormData();
            formData.append('image', imageFile);

            const response = await fetch('/api/quiz/upload-image', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('teacherToken')}`
                },
                body: formData
            });

            if (response.ok) {
                const result = await response.json();
                return result.imageUrl;
            } else {
                console.error('Image upload failed');
                return null;
            }
        } catch (error) {
            console.error('Image upload error:', error);
            return null;
        }
    }

    extractQuestions(formData) {
        const questions = [];
        const questionNumbers = new Set();

        // Get all question numbers
        for (let [key, value] of formData.entries()) {
            if (key.startsWith('question') && key !== 'title' && key !== 'duration' && key !== 'description') {
                const questionNum = key.replace('question', '');
                // Handle both "question1" and "questionText1" format if exists
                const num = questionNum.replace('Text', '');
                questionNumbers.add(num);
            }
        }

        // Build questions array
        questionNumbers.forEach(questionNum => {
            const question = formData.get(`question${questionNum}`);
            const qtype = formData.get(`qtype${questionNum}`) || 'MCQ';
            const marks = formData.get(`questionMarks${questionNum}`);

            if (question && marks !== null) {
                let correctAnswer = '';
                let options = [];

                if (qtype === 'SHORT_ANSWER') {
                    // For short answer, get the answer directly
                    correctAnswer = formData.get(`answer${questionNum}`) || '';
                } else {
                    // For other types, get the selected option
                    const correctIndex = formData.get(`correct${questionNum}`);

                    // Extract all options
                    let optionIndex = 0;
                    while (formData.get(`option${questionNum}_${optionIndex}`)) {
                        options.push(formData.get(`option${questionNum}_${optionIndex}`));
                        optionIndex++;
                    }

                    if (correctIndex !== null && options.length > 0) {
                        correctAnswer = options[parseInt(correctIndex)];
                    }
                }

                const questionData = {
                    question: question.trim(),
                    question_type: qtype,
                    options: qtype === 'SHORT_ANSWER' ? [] : options,
                    correctAnswer: correctAnswer,
                    marks: parseInt(marks)
                };

                questions.push(questionData);
            }
        });

        return questions;
    }

    showQuizForm(method) {
        document.querySelector('.creation-options').style.display = 'none';

        if (method === 'manual') {
            document.getElementById('manualQuizForm').style.display = 'block';
            // ensure auto form hidden
            document.getElementById('autoQuizForm').style.display = 'none';
        } else if (method === 'auto') {
            // show the auto form wrapper
            document.getElementById('autoQuizForm').style.display = 'block';

            // In your desired behavior you want only upload section visible — hide and disable bank
            this.setSectionDisabled('autoBankSection', true);     // hide + disable bank inputs
            this.setSectionDisabled('autoUploadSection', false);  // show + enable upload inputs

            // hide the radio mode selection if you don't want the user to change
            const modeSelection = document.querySelector('.auto-mode-selection');
            if (modeSelection) modeSelection.style.display = 'none';
        }
    }


    resetQuestions() {
        const questionsContainer = document.getElementById('questionsContainer');
        questionsContainer.innerHTML = '';
        this.questionCounter = 0;
        this.addQuestion();
    }

    showQuizCodeModal(code) {
        document.getElementById('quizCodeDisplay').textContent = code;
        document.getElementById('quizCodeModal').style.display = 'block';
    }

    closeModal(modalId) {
        document.getElementById(modalId).style.display = 'none';
    }

    async startQuiz() {
        if (!this.currentQuizId) {
            alert('No quiz selected to start.');
            return;
        }

        try {
            const response = await fetch(`/api/quiz/start/${this.currentQuizId}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('teacherToken')}`
                }
            });

            const result = await response.json();

            if (response.ok) {
                alert('Quiz started successfully!');
                this.closeModal('quizCodeModal');
                // Redirect to teacher dashboard
                window.location.href = '/teacher-dashboard';
            } else {
                alert('Error: ' + result.message);
            }
        } catch (error) {
            console.error('Start quiz error:', error);
            alert('Failed to start quiz. Please try again.');
        }
    }

    copyQuizCode() {
        const code = document.getElementById('quizCodeDisplay').textContent;
        navigator.clipboard.writeText(code).then(() => {
            alert('Quiz code copied to clipboard!');
        }).catch(() => {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = code;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            alert('Quiz code copied to clipboard!');
        });
    }

    previewQuiz() {
        const form = document.getElementById('manualQuizFormElement');
        const formData = new FormData(form);

        if (!this.validateManualQuizForm(formData)) {
            return;
        }

        const questions = this.extractQuestions(formData);
        const title = formData.get('title');
        const description = formData.get('description');
        const duration = formData.get('duration');

        let previewHTML = `
            <div class="quiz-preview">
                <h3>${title}</h3>
                <p><strong>Description:</strong> ${description || 'No description'}</p>
                <p><strong>Duration:</strong> ${duration} minutes</p>
                <p><strong>Questions:</strong> ${questions.length}</p>
                <hr>
        `;

        questions.forEach((q, index) => {
            previewHTML += `
                <div class="preview-question">
                    <h4>Question ${index + 1}</h4>
                    <p>${q.question}</p>
                    <p><strong>Marks:</strong> ${q.marks}</p>
                    <div class="preview-options">
                        ${q.options.map((option, optIndex) => `
                            <div class="preview-option ${option === q.correctAnswer ? 'correct' : ''}">
                                ${optIndex + 1}. ${option} ${option === q.correctAnswer ? '✓' : ''}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        });

        previewHTML += '</div>';

        document.getElementById('previewContent').innerHTML = previewHTML;
        document.getElementById('previewModal').style.display = 'block';
    }

    async validateExcelFile() {
        const fileInput = document.getElementById('uploadFile');
        const file = fileInput.files[0];

        if (!file) {
            alert('Please select a file first.');
            return;
        }

        // Check file extension
        const allowedExtensions = ['.xlsx', '.xls'];
        const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));

        if (!allowedExtensions.includes(fileExtension)) {
            alert('Please select a valid Excel file (.xlsx or .xls)');
            return;
        }

        // Check file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('File size must be less than 5MB');
            return;
        }

        // Create FormData for validation
        const formData = new FormData();
        formData.append('excelFile', file);

        try {
            const response = await fetch('/api/quiz/validate-excel', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('teacherToken')}`
                },
                body: formData
            });

            const result = await response.json();

            if (response.ok) {
                if (result.isValid) {
                    alert(`✅ ${result.message}\n\nFound ${result.questionsCount} valid questions in the file.`);
                } else {
                    alert(`❌ ${result.message}`);
                }
            } else {
                alert('Error: ' + result.message);
            }
        } catch (error) {
            console.error('Validate file error:', error);
            alert('Failed to validate file. Please try again.');
        }
    }

    downloadExcelTemplate() {
        // Create sample data for the template
        const templateData = [
            ['Question', 'A', 'B', 'C', 'D', 'Correct'],
            ['What is 2+2?', '3', '4', '5', '6', 'B'],
            ['What is the capital of France?', 'London', 'Berlin', 'Paris', 'Madrid', 'C'],
            ['Which planet is closest to the Sun?', 'Venus', 'Earth', 'Mercury', 'Mars', 'C'],
            ['What is the largest ocean on Earth?', 'Atlantic', 'Indian', 'Arctic', 'Pacific', 'D']
        ];

        // Create workbook and worksheet
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(templateData);

        // Set column widths
        ws['!cols'] = [
            { width: 30 }, // Question
            { width: 15 }, // A
            { width: 15 }, // B
            { width: 15 }, // C
            { width: 15 }, // D
            { width: 12 }  // Correct
        ];

        // Add worksheet to workbook
        XLSX.utils.book_append_sheet(wb, ws, 'Quiz Template');

        // Generate and download file
        const fileName = 'quiz_template.xlsx';
        XLSX.writeFile(wb, fileName);
    }

    async downloadQuizAnswers() {
        if (!this.currentQuizId) {
            alert('No quiz available to download answers.');
            return;
        }

        try {
            const response = await fetch(`/api/quiz/${this.currentQuizId}/answers-pdf`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('teacherToken')}`
                }
            });

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `quiz_answers_${this.currentQuizId}.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                const result = await response.json();
                alert('Error: ' + result.message);
            }
        } catch (error) {
            console.error('Download answers error:', error);
            alert('Failed to download answer key. Please try again.');
        }
    }
}

// Initialize create quiz when page loads
let createQuiz;
document.addEventListener('DOMContentLoaded', () => {
    createQuiz = new CreateQuiz();
});
