// Demo Quiz Application
class DemoQuiz {
    constructor() {
        this.currentCategory = 'states'; // Default to states category
        this.questionCount = 10;
        this.timeLimit = 20;
        // this.fullscreenMode = true;
        // this.securityMode = true;
        this.quizData = [];
        this.userAnswers = [];
        this.currentQuestionIndex = 0;
        this.timer = null;
        this.timeLeft = 0;
        this.startTime = null;
        this.warnings = 0;
        this.inQuiz = false;
        this.quizDuration = 0; // Total quiz duration in minutes
        this.quizStartTime = null; // When quiz started
        this.quizTimer = null; // Quiz duration timer

        this.initializeElements();
        this.bindEvents();
        this.loadQuizData();
    }

    initializeElements() {
        // Quiz sections
        this.quizSelection = document.getElementById('quizSelection');
        this.quizInterface = document.getElementById('quizInterface');
        this.quizResults = document.getElementById('quizResults');

        // Quiz selection elements
        this.categoryCards = document.querySelectorAll('.category-card');
        this.questionCountSelect = document.getElementById('questionCount');
        this.timeLimitSelect = document.getElementById('timeLimit');
        // this.fullscreenCheckbox = document.getElementById('fullscreenMode');
        // this.securityCheckbox = document.getElementById('securityMode');
        this.startQuizBtn = document.getElementById('startQuizBtn');
        this.previewQuizBtn = document.getElementById('previewQuizBtn');

        // Quiz interface elements
        this.quizTitle = document.getElementById('quizTitle');
        this.questionCounter = document.getElementById('questionCounter');
        this.timeRemaining = document.getElementById('timeRemaining');
        this.questionText = document.getElementById('questionText');
        this.questionImage = document.getElementById('questionImage');
        this.optionsContainer = document.getElementById('optionsContainer');
        this.prevQuestionBtn = document.getElementById('prevQuestionBtn');
        this.nextQuestionBtn = document.getElementById('nextQuestionBtn');
        this.submitQuizBtn = document.getElementById('submitQuizBtn');
        this.exitQuizBtn = document.getElementById('exitQuizBtn');
        this.securityWarning = document.getElementById('securityWarning');
        

        // Results elements
        this.finalScore = document.getElementById('finalScore');
        this.finalPercentage = document.getElementById('finalPercentage');
        this.timeTaken = document.getElementById('timeTaken');
        this.performanceText = document.getElementById('performanceText');
        this.questionResults = document.getElementById('questionResults');
        this.retryQuizBtn = document.getElementById('retryQuizBtn');
        this.newQuizBtn = document.getElementById('newQuizBtn');
        this.homeBtn = document.getElementById('homeBtn');

        // Modal elements
        this.previewModal = document.getElementById('previewModal');
        this.previewQuestions = document.getElementById('previewQuestions');
        this.closePreviewBtn = document.getElementById('closePreviewBtn');
        this.startFromPreviewBtn = document.getElementById('startFromPreviewBtn');
        this.securityModal = document.getElementById('securityModal');
        this.securityMessage = document.getElementById('securityMessage');
        this.securityOkBtn = document.getElementById('securityOkBtn');
        this.securityCloseBtn = document.getElementById('securityCloseBtn');

        // Navigation
        this.backToHome = document.getElementById('backToHome');
    }

    bindEvents() {
        // Category selection
        this.categoryCards.forEach(card => {
            card.addEventListener('click', () => this.selectCategory(card));
        });

        // Settings changes
        this.questionCountSelect.addEventListener('change', () => this.updateStartButton());
        this.timeLimitSelect.addEventListener('change', () => this.updateStartButton());
        // this.fullscreenCheckbox.addEventListener('change', () => this.updateStartButton());
        // this.securityCheckbox.addEventListener('change', () => this.updateStartButton());

        // Quiz actions
        this.startQuizBtn.addEventListener('click', () => this.startQuiz());
        this.previewQuizBtn.addEventListener('click', () => this.showPreview());

        // Quiz navigation
        this.prevQuestionBtn.addEventListener('click', () => this.previousQuestion());
        this.nextQuestionBtn.addEventListener('click', () => this.nextQuestion());
        this.submitQuizBtn.addEventListener('click', () => this.submitQuiz());
        this.exitQuizBtn.addEventListener('click', () => this.exitQuiz());
        

        // Results actions
        this.retryQuizBtn.addEventListener('click', () => this.retryQuiz());
        this.newQuizBtn.addEventListener('click', () => this.newQuiz());
        this.homeBtn.addEventListener('click', () => this.goHome());

        // Modal actions
        this.closePreviewBtn.addEventListener('click', () => this.closePreview());
        this.startFromPreviewBtn.addEventListener('click', () => this.startFromPreview());
        this.securityOkBtn.addEventListener('click', () => this.closeSecurityModal());
        this.securityCloseBtn.addEventListener('click', () => this.closeSecurityModal());

        // Navigation
        this.backToHome.addEventListener('click', () => this.goHome());

        // Security features
        // this.setupSecurityFeatures();
        
        // Add click outside modal to close
        this.setupModalClickOutside();
    }

    loadQuizData() {
        // Quiz data for Indian States & Capitals only
        this.quizCategories = {
            states: {
                title: "Indian States & Capitals",
                questions: [
                    { state: "Maharashtra", capital: "Mumbai", options: ["Mumbai", "Pune", "Nagpur", "Thane"], correct: 0 },
                    { state: "Karnataka", capital: "Bengaluru", options: ["Mysore", "Bengaluru", "Mangalore", "Hubli"], correct: 1 },
                    { state: "Tamil Nadu", capital: "Chennai", options: ["Chennai", "Coimbatore", "Madurai", "Salem"], correct: 0 },
                    { state: "Kerala", capital: "Thiruvananthapuram", options: ["Kochi", "Thiruvananthapuram", "Kozhikode", "Thrissur"], correct: 1 },
                    { state: "Andhra Pradesh", capital: "Amaravati", options: ["Hyderabad", "Amaravati", "Visakhapatnam", "Vijayawada"], correct: 1 },
                    { state: "Telangana", capital: "Hyderabad", options: ["Hyderabad", "Warangal", "Karimnagar", "Nizamabad"], correct: 0 },
                    { state: "Gujarat", capital: "Gandhinagar", options: ["Ahmedabad", "Surat", "Gandhinagar", "Vadodara"], correct: 2 },
                    { state: "Rajasthan", capital: "Jaipur", options: ["Jaipur", "Jodhpur", "Udaipur", "Kota"], correct: 0 },
                    { state: "Madhya Pradesh", capital: "Bhopal", options: ["Indore", "Bhopal", "Jabalpur", "Gwalior"], correct: 1 },
                    { state: "Uttar Pradesh", capital: "Lucknow", options: ["Kanpur", "Lucknow", "Varanasi", "Agra"], correct: 1 },
                    { state: "Bihar", capital: "Patna", options: ["Patna", "Gaya", "Bhagalpur", "Muzaffarpur"], correct: 0 },
                    { state: "West Bengal", capital: "Kolkata", options: ["Kolkata", "Howrah", "Durgapur", "Asansol"], correct: 0 },
                    { state: "Odisha", capital: "Bhubaneswar", options: ["Bhubaneswar", "Cuttack", "Rourkela", "Brahmapur"], correct: 0 },
                    { state: "Jharkhand", capital: "Ranchi", options: ["Ranchi", "Jamshedpur", "Dhanbad", "Bokaro"], correct: 0 },
                    { state: "Chhattisgarh", capital: "Raipur", options: ["Raipur", "Bhilai", "Durg", "Bilaspur"], correct: 0 },
                    { state: "Punjab", capital: "Chandigarh", options: ["Amritsar", "Chandigarh", "Ludhiana", "Jalandhar"], correct: 1 },
                    { state: "Haryana", capital: "Chandigarh", options: ["Gurgaon", "Chandigarh", "Faridabad", "Hisar"], correct: 1 },
                    { state: "Himachal Pradesh", capital: "Shimla", options: ["Shimla", "Manali", "Dharamshala", "Kullu"], correct: 0 },
                    { state: "Uttarakhand", capital: "Dehradun", options: ["Dehradun", "Haridwar", "Rishikesh", "Nainital"], correct: 0 },
                    { state: "Assam", capital: "Dispur", options: ["Guwahati", "Dispur", "Silchar", "Dibrugarh"], correct: 1 },
                    { state: "Manipur", capital: "Imphal", options: ["Imphal", "Thoubal", "Bishnupur", "Churachandpur"], correct: 0 },
                    { state: "Meghalaya", capital: "Shillong", options: ["Shillong", "Tura", "Jowai", "Nongstoin"], correct: 0 },
                    { state: "Mizoram", capital: "Aizawl", options: ["Aizawl", "Lunglei", "Saiha", "Champhai"], correct: 0 },
                    { state: "Nagaland", capital: "Kohima", options: ["Kohima", "Dimapur", "Mokokchung", "Tuensang"], correct: 0 },
                    { state: "Tripura", capital: "Agartala", options: ["Agartala", "Udaipur", "Dharmanagar", "Kailasahar"], correct: 0 },
                    { state: "Sikkim", capital: "Gangtok", options: ["Gangtok", "Namchi", "Mangan", "Gyalshing"], correct: 0 },
                    { state: "Arunachal Pradesh", capital: "Itanagar", options: ["Itanagar", "Naharlagun", "Pasighat", "Bomdila"], correct: 0 },
                    { state: "Goa", capital: "Panaji", options: ["Panaji", "Margao", "Vasco da Gama", "Mapusa"], correct: 0 },
                    // Union Territories
                    { state: "Delhi", capital: "New Delhi", options: ["New Delhi", "Old Delhi", "Central Delhi", "South Delhi"], correct: 0 },
                    { state: "Puducherry", capital: "Puducherry", options: ["Puducherry", "Karaikal", "Mahe", "Yanam"], correct: 0 },
                    { state: "Chandigarh", capital: "Chandigarh", options: ["Chandigarh", "Panchkula", "Mohali", "Zirakpur"], correct: 0 },
                    { state: "Dadra and Nagar Haveli and Daman and Diu", capital: "Silvassa", options: ["Daman", "Diu", "Silvassa", "Nagar Haveli"], correct: 2 },
                    { state: "Lakshadweep", capital: "Kavaratti", options: ["Kavaratti", "Agatti", "Minicoy", "Kadmat"], correct: 0 },
                    { state: "Andaman and Nicobar Islands", capital: "Port Blair", options: ["Port Blair", "Car Nicobar", "Havelock", "Neil Island"], correct: 0 },
                    { state: "Ladakh", capital: "Leh", options: ["Leh", "Kargil", "Drass", "Zanskar"], correct: 0 },
                    { state: "Jammu and Kashmir", capital: "Srinagar", options: ["Srinagar", "Jammu", "Anantnag", "Baramulla"], correct: 0 }
                ]
            }
        };
    }

    selectCategory(card) {
        // Remove selection from all cards
        this.categoryCards.forEach(c => c.classList.remove('selected'));

        // Add selection to clicked card
        card.classList.add('selected');

        // Store selected category
        this.currentCategory = card.dataset.category;

        // Update start button
        this.updateStartButton();
    }

    updateStartButton() {
        const canStart = this.currentCategory &&
            this.questionCountSelect.value &&
            this.timeLimitSelect.value;

        this.startQuizBtn.disabled = !canStart;

        if (canStart) {
            this.questionCount = parseInt(this.questionCountSelect.value);
            this.timeLimit = parseInt(this.timeLimitSelect.value);
            // this.fullscreenMode = this.fullscreenCheckbox.checked;
            // this.securityMode = this.securityCheckbox.checked;
        }
    }

    startQuiz() {
        if (!this.currentCategory) return;

        // Get quiz data for selected category
        const categoryData = this.quizCategories[this.currentCategory];
        
        // Always select random questions from the full pool
        this.quizData = this.shuffleArray([...categoryData.questions]).slice(0, this.questionCount);
        this.userAnswers = new Array(this.questionCount).fill(null);
        
        // Debug: Log the selected questions to verify randomization
        console.log(`Selected ${this.questionCount} random questions:`, this.quizData.map(q => q.state));

        // Reset quiz state
        this.currentQuestionIndex = 0;
        this.warnings = 0;
        this.inQuiz = true;
        this.startTime = Date.now();
        this.quizStartTime = Date.now();
        
        // Calculate total quiz duration from selected time limit (minutes)
        // timeLimit select already represents total quiz time in minutes
        this.quizDuration = this.timeLimit; // minutes

        // Update UI
        this.quizTitle.textContent = `${categoryData.title} - ${this.questionCount} Random Questions`;
        this.showQuizInterface();
        this.displayQuestion();

        // Start quiz duration timer
        this.startQuizDurationTimer();

        // Enable security features if selected
        // if (this.securityMode) {
        //     this.enableSecurityFeatures();
        //     this.enableImmediateAutoSubmit();
        // }

        // Force fullscreen if selected
        // if (this.fullscreenMode) {
        //     this.requestFullscreen();
        //     // Start monitoring fullscreen status
        //     this.monitorFullscreen();
        // }

        // Show security warning if fullscreen is required
        // if (this.fullscreenMode && !document.fullscreenElement) {
        //     setTimeout(() => {
        //         if (!document.fullscreenElement) {
        //             this.showSecurityWarning('Please enable fullscreen mode for the best quiz experience!');
        //         }
        //     }, 1000);
        // }
    }

    showQuizInterface() {
        this.quizSelection.style.display = 'none';
        this.quizInterface.style.display = 'block';
        this.quizResults.style.display = 'none';
        
        // Add security mode classes
        // if (this.securityMode) {
        //     this.quizInterface.classList.add('security-mode');
        // }
        // if (this.fullscreenMode) {
        //     this.quizInterface.classList.add('fullscreen-mode');
        // }

        // // If fullscreen is required, block interactions until enabled
        // if (this.fullscreenMode && !document.fullscreenElement) {
        //     this.showFullscreenPrompt();
        //     // Add an overlay gate to block interactions
        //     this.addFullscreenGate();
        // }
    }

    displayQuestion() {
        if (this.timer) clearInterval(this.timer);

        const question = this.quizData[this.currentQuestionIndex];
        
        // Debug: Log question data
        console.log('Displaying question:', question);
        console.log('Question index:', this.currentQuestionIndex);
        console.log('Quiz data length:', this.quizData.length);

        // Update question counter and progress
        this.questionCounter.textContent = `Question ${this.currentQuestionIndex + 1} of ${this.quizData.length}`;
        this.updateProgressBar();

        // Display question in the proper format
        this.questionText.innerHTML = `
            <div class="question-format">
                <span class="question-prefix">Which is the capital of</span>
                <span class="state-name">${question.state}</span>
                <span class="question-suffix">?</span>
            </div>
        `;

        // Clear and display options
        this.optionsContainer.innerHTML = '';
        console.log('Options for question:', question.options);
        
        if (question.options && question.options.length > 0) {
            question.options.forEach((option, index) => {
                const optionBtn = document.createElement('button');
                optionBtn.className = 'option-btn';
                optionBtn.textContent = option;
                optionBtn.dataset.index = index;

                // Check if this option was previously selected
                if (this.userAnswers[this.currentQuestionIndex] === index) {
                    optionBtn.classList.add('selected');
                }

                optionBtn.addEventListener('click', () => this.selectOption(optionBtn, index));
                this.optionsContainer.appendChild(optionBtn);
            });
        } else {
            console.error('No options found for question:', question);
            this.optionsContainer.innerHTML = '<p>Error: No options available for this question.</p>';
        }
        
        console.log('Options container children:', this.optionsContainer.children.length);

        // Update navigation buttons
        this.prevQuestionBtn.disabled = this.currentQuestionIndex === 0;
        this.nextQuestionBtn.style.display = this.currentQuestionIndex < this.quizData.length - 1 ? 'block' : 'none';
        this.submitQuizBtn.style.display = this.currentQuestionIndex === this.quizData.length - 1 ? 'block' : 'none';

        // Start per-question timer = total quiz time / total questions
        const totalQuestions = Math.max(1, this.quizData.length);
        const perQuestionSeconds = Math.max(1, Math.floor((this.quizDuration * 60) / totalQuestions));
        this.timeLeft = perQuestionSeconds;
        this.updateTimer();
        this.timer = setInterval(() => {
            this.timeLeft--;
            this.updateTimer();
            if (this.timeLeft <= 0) {
                clearInterval(this.timer);
                this.autoAdvance();
            }
        }, 1000);
    }

    updateProgressBar() {
        const progressFill = document.getElementById('progressFill');
        if (progressFill) {
            const progress = Math.round((this.currentQuestionIndex + 1) / this.quizData.length * 100);
            progressFill.style.width = `${progress}%`;
        }
    }

    updateTimer() {
        this.timeRemaining.textContent = `⏰ ${this.timeLeft}s`;

        if (this.timeLeft <= 5) {
            this.timeRemaining.style.color = 'var(--error)';
            this.timeRemaining.style.animation = 'pulse 0.5s infinite';
        } else {
            this.timeRemaining.style.color = 'var(--coral-pink)';
            this.timeRemaining.style.animation = 'none';
        }
    }

    selectOption(button, index) {
        // Remove selection from all options
        this.optionsContainer.querySelectorAll('.option-btn').forEach(btn => {
            btn.classList.remove('selected');
        });

        // Add selection to clicked option
        button.classList.add('selected');

        // Store answer
        this.userAnswers[this.currentQuestionIndex] = index;
    }


    previousQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.displayQuestion();
        }
    }

    nextQuestion() {
        if (this.currentQuestionIndex < this.quizData.length - 1) {
            this.currentQuestionIndex++;
            this.displayQuestion();
        }
    }

    autoAdvance() {
        if (this.currentQuestionIndex < this.quizData.length - 1) {
            this.currentQuestionIndex++;
            this.displayQuestion();
        } else {
            this.submitQuiz();
        }
    }

    submitQuiz() {
        this.inQuiz = false;
        this.disableSecurityFeatures();
        this.exitFullscreen();
        this.stopFullscreenMonitoring();

        // Remove security mode classes
        this.quizInterface.classList.remove('security-mode', 'fullscreen-mode');

        if (this.timer) clearInterval(this.timer);
        if (this.quizTimer) clearInterval(this.quizTimer);

        this.showResults();
    }

    startQuizDurationTimer() {
        if (this.quizTimer) clearInterval(this.quizTimer);
        
        const totalDurationSeconds = this.quizDuration * 60; // Convert minutes to seconds
        let elapsedSeconds = 0;
        
        this.quizTimer = setInterval(() => {
            elapsedSeconds++;
            
            // Check if quiz duration has expired
            if (elapsedSeconds >= totalDurationSeconds) {
                clearInterval(this.quizTimer);
                this.quizTimeExpired();
            }
        }, 1000);
    }

    quizTimeExpired() {
        // Quiz duration expired - auto submit
        this.showSecurityWarning('Quiz time has expired! Quiz will be submitted automatically.');
        setTimeout(() => {
            this.submitQuiz();
        }, 2000);
    }

    showResults() {
        this.quizInterface.style.display = 'none';
        this.quizResults.style.display = 'block';

        // Calculate results
        const correctAnswers = this.userAnswers.filter((answer, index) =>
            answer === this.quizData[index].correct
        ).length;

        const percentage = Math.round((correctAnswers / this.quizData.length) * 100);
        const timeTaken = Math.round((Date.now() - this.startTime) / 1000);
        const minutes = Math.floor(timeTaken / 60);
        const seconds = timeTaken % 60;
        const unansweredQuestions = this.userAnswers.filter(answer => answer === null).length;

        // Display summary
        this.finalScore.textContent = `${correctAnswers}/${this.quizData.length}`;
        this.finalPercentage.textContent = `${percentage}%`;
        this.timeTaken.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        // Enhanced performance analysis
        const performanceAnalysis = this.analyzePerformance(percentage, correctAnswers, this.quizData.length, timeTaken, unansweredQuestions);
        
        this.performanceText.innerHTML = performanceAnalysis.message;
        this.performanceText.style.color = performanceAnalysis.color;

        // Display detailed results with performance insights
        this.displayDetailedResults(performanceAnalysis);

        // Scroll to results
        this.quizResults.scrollIntoView({ behavior: 'smooth' });
    }

    analyzePerformance(percentage, correctAnswers, totalQuestions, timeTaken, unansweredQuestions) {
        let message = '';
        let color = '';
        let category = '';
        let suggestions = [];

        // Determine performance category
        if (percentage >= 95) {
            category = 'Excellent';
            color = 'var(--success)';
            message = '🏆 <strong>Outstanding Performance!</strong><br>You have exceptional knowledge of Indian States & Capitals!';
            suggestions = [
                'You have mastered this topic completely!',
                'Consider exploring more advanced geography topics.',
                'You could help others learn this subject.'
            ];
        } else if (percentage >= 85) {
            category = 'Very Good';
            color = 'var(--success)';
            message = '🌟 <strong>Great Job!</strong><br>You have very good knowledge with minor gaps.';
            suggestions = [
                'Review the questions you missed.',
                'Focus on the states/UTs you got wrong.',
                'You\'re very close to mastery!'
            ];
        } else if (percentage >= 75) {
            category = 'Good';
            color = 'var(--primary)';
            message = '👍 <strong>Good Work!</strong><br>You have solid knowledge with room for improvement.';
            suggestions = [
                'Study the incorrect answers carefully.',
                'Practice with more quizzes to improve.',
                'Focus on memorizing state-capital pairs.'
            ];
        } else if (percentage >= 60) {
            category = 'Average';
            color = 'var(--warning)';
            message = '📚 <strong>Average Performance</strong><br>You have basic knowledge but need more practice.';
            suggestions = [
                'Spend more time studying Indian geography.',
                'Use flashcards for state-capital pairs.',
                'Take more practice quizzes regularly.'
            ];
        } else if (percentage >= 40) {
            category = 'Below Average';
            color = 'var(--error)';
            message = '📖 <strong>Needs Improvement</strong><br>You need to study more to improve your knowledge.';
            suggestions = [
                'Start with basic state-capital memorization.',
                'Use visual aids like maps for learning.',
                'Take shorter quizzes to build confidence.'
            ];
        } else {
            category = 'Poor';
            color = 'var(--error)';
            message = '💪 <strong>Keep Learning!</strong><br>Don\'t worry, everyone starts somewhere. Practice makes perfect!';
            suggestions = [
                'Begin with learning major states first.',
                'Use interactive learning methods.',
                'Take it step by step, don\'t rush.'
            ];
        }

        // Add time analysis
        const avgTimePerQuestion = timeTaken / totalQuestions;
        if (avgTimePerQuestion < 10) {
            suggestions.push('You answered quickly - make sure to read questions carefully.');
        } else if (avgTimePerQuestion > 20) {
            suggestions.push('You took your time - consider practicing to improve speed.');
        }

        // Add unanswered questions analysis
        if (unansweredQuestions > 0) {
            suggestions.push(`You left ${unansweredQuestions} question(s) unanswered - try to answer all questions next time.`);
        }

        return {
            category,
            color,
            message,
            suggestions,
            percentage,
            correctAnswers,
            totalQuestions,
            timeTaken,
            unansweredQuestions
        };
    }

    displayDetailedResults(performanceAnalysis) {
        this.questionResults.innerHTML = '';

        // Add performance insights section
        const insightsSection = document.createElement('div');
        insightsSection.className = 'performance-insights';
        insightsSection.innerHTML = `
            <h4>📊 Performance Analysis</h4>
            <div class="insights-grid">
                <div class="insight-item">
                    <strong>Performance Level:</strong> ${performanceAnalysis.category}
                </div>
                <div class="insight-item">
                    <strong>Accuracy:</strong> ${performanceAnalysis.percentage}%
                </div>
                <div class="insight-item">
                    <strong>Correct Answers:</strong> ${performanceAnalysis.correctAnswers}/${performanceAnalysis.totalQuestions}
                </div>
                <div class="insight-item">
                    <strong>Unanswered:</strong> ${performanceAnalysis.unansweredQuestions} questions
                </div>
            </div>
            <div class="suggestions-section">
                <h5>💡 Suggestions for Improvement:</h5>
                <ul class="suggestions-list">
                    ${performanceAnalysis.suggestions.map(suggestion => `<li>${suggestion}</li>`).join('')}
                </ul>
            </div>
        `;
        this.questionResults.appendChild(insightsSection);

        // Add detailed question results
        const questionsSection = document.createElement('div');
        questionsSection.innerHTML = '<h4>📋 Question-by-Question Review</h4>';
        this.questionResults.appendChild(questionsSection);

        this.quizData.forEach((question, index) => {
            const userAnswer = this.userAnswers[index];
            const isCorrect = userAnswer === question.correct;

            const resultItem = document.createElement('div');
            resultItem.className = `question-result-item ${isCorrect ? 'correct' : 'incorrect'}`;

            resultItem.innerHTML = `
                <div class="question-number">${index + 1}</div>
                <div class="question-text-small">
                    <div class="question-format-small">
                        <span class="question-prefix-small">Which is the capital of</span>
                        <span class="state-name-small">${question.state}</span>
                        <span class="question-suffix-small">?</span>
                    </div>
                </div>
                <div class="user-answer ${userAnswer === null ? 'unanswered' : ''}">
                    ${userAnswer !== null ? question.options[userAnswer] : 'Not answered'}
                </div>
                <div class="correct-answer">${question.options[question.correct]}</div>
                <div class="status-indicator ${isCorrect ? 'status-correct' : 'status-incorrect'}">
                    ${isCorrect ? '✅' : '❌'}
                </div>
            `;

            this.questionResults.appendChild(resultItem);
        });
    }

    showPreview() {
        if (!this.currentCategory) return;

        const categoryData = this.quizCategories[this.currentCategory];
        const previewQuestions = this.shuffleArray([...categoryData.questions]).slice(0, Math.min(5, this.questionCount));

        this.previewQuestions.innerHTML = '';

        previewQuestions.forEach((question, index) => {
            const questionDiv = document.createElement('div');
            questionDiv.className = 'preview-question';
            questionDiv.innerHTML = `
                <h4>Question ${index + 1}</h4>
                <div class="question-format-preview">
                    <span class="question-prefix-preview">Which is the capital of</span>
                    <span class="state-name-preview">${question.state}</span>
                    <span class="question-suffix-preview">?</span>
                </div>
                <div class="preview-options">
                    ${question.options.map((option, optIndex) =>
                `<span class="preview-option ${optIndex === question.correct ? 'correct' : ''}">${option}</span>`
            ).join('')}
                </div>
            `;
            this.previewQuestions.appendChild(questionDiv);
        });

        this.previewModal.style.display = 'block';
    }

    closePreview() {
        this.previewModal.style.display = 'none';
    }

    startFromPreview() {
        this.closePreview();
        this.startQuiz();
    }

    retryQuiz() {
        this.showQuizInterface();
        this.startQuiz();
    }

    newQuiz() {
        this.quizResults.style.display = 'none';
        this.quizSelection.style.display = 'block';
        this.currentCategory = null;
        this.categoryCards.forEach(c => c.classList.remove('selected'));
        this.updateStartButton();
    }

    exitQuiz() {
        if (confirm('Are you sure you want to exit the quiz? Your progress will be lost.')) {
            this.inQuiz = false;
            this.disableSecurityFeatures();
            this.stopFullscreenMonitoring();
            this.exitFullscreen();
            
            // Remove security mode classes
            this.quizInterface.classList.remove('security-mode', 'fullscreen-mode');
            
            if (this.timer) clearInterval(this.timer);
            if (this.quizTimer) clearInterval(this.quizTimer);

            // Go directly to quiz selection
            this.goToQuizSelection();
        }
    }

    // Add this helper method
    goToQuizSelection() {
        this.quizInterface.style.display = 'none';
        this.quizResults.style.display = 'none';
        this.quizSelection.style.display = 'block';
    }

    goHome() {
        window.location.href = '/';
    }

    // Enhanced Security Features
    // setupSecurityFeatures() {
        // Block copy, cut, paste
        // ['copy', 'cut', 'paste'].forEach(event => {
        //     document.addEventListener(event, (e) => {
        //         if (this.inQuiz && this.securityMode) {
        //             e.preventDefault();
        //             this.showSecurityWarning('Copy/Cut/Paste is not allowed during quiz!');
        //         }
        //     });
        // });

        // Enhanced fullscreen monitoring with warning system
        // document.addEventListener('fullscreenchange', () => {
        //     if (this.inQuiz && this.securityMode && !document.fullscreenElement) {
        //         this.handleFullscreenExit();
        //     }
        // });

        // // Tab switching detection -> immediate auto-submit
        // window.addEventListener('blur', () => {
        //     if (this.inQuiz && this.securityMode) {
        //         this.immediateAutoSubmit('tab-switch');
        //     }
        // });

        // document.addEventListener('visibilitychange', () => {
        //     if (this.inQuiz && this.securityMode && document.visibilityState === 'hidden') {
        //         this.immediateAutoSubmit('tab-hidden');
        //     }
        // });

        // // Immediate auto-submit on ANY key press
        // document.addEventListener('keydown', (e) => {
        //     if (this.inQuiz && this.securityMode) {
        //         e.preventDefault();
        //         this.immediateAutoSubmit('key-press');
        //     }
        // });

        // // Text selection blocking
        // document.addEventListener('selectstart', (e) => {
        //     if (this.inQuiz && this.securityMode) {
        //         e.preventDefault();
        //         this.showSecurityWarning('Selecting text is not allowed during quiz!');
        //         this.handleSecurityViolation();
        //     }
        // });

        // // Right click blocking
        // document.addEventListener('contextmenu', (e) => {
        //     if (this.inQuiz && this.securityMode) {
        //         e.preventDefault();
        //         this.showSecurityWarning('Right click is disabled during quiz!');
        //         this.handleSecurityViolation();
        //     }
        // });

        // // Block drag and drop
        // document.addEventListener('dragstart', (e) => {
        //     if (this.inQuiz && this.securityMode) {
        //         e.preventDefault();
        //         this.showSecurityWarning('Drag and drop is not allowed during quiz!');
        //         this.handleSecurityViolation();
        //     }
        // });

        // // Block print
        // window.addEventListener('beforeprint', (e) => {
        //     if (this.inQuiz && this.securityMode) {
        //         e.preventDefault();
        //         this.showSecurityWarning('Printing is not allowed during quiz!');
        //         this.handleSecurityViolation();
        //     }
        // });

        // // Block save page
        // document.addEventListener('keydown', (e) => {
        //     if (this.inQuiz && this.securityMode && e.ctrlKey && e.key === 's') {
        //         e.preventDefault();
        //         this.showSecurityWarning('Saving page is not allowed during quiz!');
        //         this.handleSecurityViolation();
        //     }
        // });

        // // Block view source
        // document.addEventListener('keydown', (e) => {
        //     if (this.inQuiz && this.securityMode && e.ctrlKey && e.key === 'u') {
        //         e.preventDefault();
        //         this.showSecurityWarning('View source is not allowed during quiz!');
        //         this.handleSecurityViolation();
        //     }
        // });

        // // App exit -> best-effort immediate submit without prompt
        // window.addEventListener('beforeunload', () => {
        //     if (this.inQuiz && this.securityMode) {
        //         this.submitBestEffort();
        //     }
        // });
    // }

    enableSecurityFeatures() {
        // Security features are enabled by default
    }

    disableSecurityFeatures() {
        // Security features are disabled when quiz ends
    }

    showSecurityWarning(message) {
        this.warnings++;
        this.securityMessage.textContent = `${message} (Warning ${this.warnings}/3)`;
        this.securityModal.style.display = 'block';

        // Add a small delay to ensure modal is visible
        setTimeout(() => {
            this.securityModal.style.display = 'block';
        }, 100);

        // Auto-submit after 3 warnings
        if (this.warnings >= 3) {
            setTimeout(() => {
                this.showSecurityWarning('Quiz auto-submitted due to repeated security violations!');
                this.submitQuiz();
            }, 2000);
        }
    }

    handleFullscreenExit() {
        // immediate auto-submit
        this.immediateAutoSubmit('fullscreen-exit');
    }

    handleSecurityViolation() {
        // immediate auto-submit
        this.immediateAutoSubmit('violation');
    }

    // enableImmediateAutoSubmit() {
    //     // Fullscreen exit is handled in setupSecurityFeatures via handleFullscreenExit
    //     // Additional guard in case other components trigger this event
    //     document.addEventListener('fullscreenchange', () => {
    //         if (this.inQuiz && this.securityMode && !document.fullscreenElement) {
    //             this.immediateAutoSubmit('fullscreen-exit');
    //         }
    //     });
    // }

    closeSecurityModal() {
        this.securityModal.style.display = 'none';
        // Don't reset warnings - they accumulate until quiz submission
        // This ensures the 3-warning system works properly
    }

    setupModalClickOutside() {
        // Close modal when clicking outside of it
        this.securityModal.addEventListener('click', (e) => {
            if (e.target === this.securityModal) {
                this.closeSecurityModal();
            }
        });
        
        this.previewModal.addEventListener('click', (e) => {
            if (e.target === this.previewModal) {
                this.closePreview();
            }
        });
    }

    requestFullscreen() {
        if (!document.fullscreenElement) {
            const el = document.documentElement;
            const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
            if (req) {
                try {
                    const p = req.call(el);
                    if (p && typeof p.then === 'function') {
                        p.catch(err => {
                            console.log('Fullscreen error:', err);
                            if (this.inQuiz) {
                                this.showSecurityWarning('Unable to enter fullscreen automatically. Click the button to enable it.');
                                this.showFullscreenPrompt();
                            }
                        });
                    }
                } catch (err) {
                    console.log('Fullscreen error (sync):', err);
                    if (this.inQuiz) {
                        this.showSecurityWarning('Unable to enter fullscreen automatically. Click the button to enable it.');
                        this.showFullscreenPrompt();
                    }
                }
            }
        }
    }

    exitFullscreen() {
        if (document.fullscreenElement) {
            const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
            if (exit) {
                try { exit.call(document); } catch (err) { console.log('Exit fullscreen error:', err); }
            }
        }
    }

    showFullscreenPrompt() {
        let prompt = document.getElementById('demoFsPrompt');
        if (!prompt) {
            prompt = document.createElement('div');
            prompt.id = 'demoFsPrompt';
            prompt.style.cssText = `
                position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
                background:#1f2937; color:#fff; padding:12px 16px; border-radius:8px; z-index:10001;
                box-shadow: 0 4px 12px rgba(0,0,0,0.2); display:flex; gap:12px; align-items:center;
            `;
            const span = document.createElement('span');
            span.textContent = 'Fullscreen is required. Click to enable:';
            const btn = document.createElement('button');
            btn.textContent = 'Enable Fullscreen';
            btn.style.cssText = 'background:#10b981; color:#fff; border:none; padding:8px 12px; border-radius:6px; cursor:pointer; font-weight:700;';
            btn.addEventListener('click', () => {
                this.requestFullscreen();
                setTimeout(() => {
                    if (document.fullscreenElement) prompt.remove();
                }, 500);
            });
            prompt.appendChild(span);
            prompt.appendChild(btn);
            document.body.appendChild(prompt);
        } else {
            prompt.style.display = 'flex';
        }
    }

    addFullscreenGate() {
        if (document.getElementById('demoFsGate')) return;
        const overlay = document.createElement('div');
        overlay.id = 'demoFsGate';
        overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;z-index:10002;backdrop-filter:blur(2px)';
        const card = document.createElement('div');
        card.style.cssText = 'background:#111827;color:#fff;padding:24px 28px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,0.35);max-width:480px;text-align:center';
        card.innerHTML = '<div style="font-weight:700;font-size:18px;margin-bottom:10px;">Fullscreen is required</div><div style="opacity:.9;margin-bottom:16px;">To continue the quiz, please enable fullscreen.</div>';
        const btn = document.createElement('button');
        btn.textContent = 'Enable Fullscreen';
        btn.style.cssText = 'background:#10b981;color:#fff;border:none;padding:10px 14px;border-radius:8px;cursor:pointer;font-weight:700;';
        btn.addEventListener('click', () => this.requestFullscreen());
        card.appendChild(btn);
        overlay.appendChild(card);
        document.body.appendChild(overlay);

        document.addEventListener('fullscreenchange', () => {
            const gate = document.getElementById('demoFsGate');
            if (gate && document.fullscreenElement) gate.remove();
        });
    }

    // Enhanced fullscreen monitoring with 3-warning system
    monitorFullscreen() {
        // if (this.fullscreenMode && this.inQuiz) {
        //     // Check every 2 seconds if fullscreen is still active
        //     this.fullscreenCheckInterval = setInterval(() => {
        //         if (!document.fullscreenElement && this.inQuiz) {
        //             this.handleFullscreenExit();
        //         }
        //     }, 2000);
        // }
    }

    stopFullscreenMonitoring() {
        if (this.fullscreenCheckInterval) {
            clearInterval(this.fullscreenCheckInterval);
            this.fullscreenCheckInterval = null;
        }
    }

    immediateAutoSubmit(reason) {
        if (!this.inQuiz) return;
        console.log('Auto-submitting due to:', reason);
        this.submitQuiz();
    }

    submitBestEffort() {
        try { if (this.timer) clearInterval(this.timer); } catch(_){}
        try { if (this.quizTimer) clearInterval(this.quizTimer); } catch(_){}
        this.inQuiz = false;
        this.showResults();
    }

    // Utility functions
    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }
}

// Initialize the demo quiz when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new DemoQuiz();
});