/* quiz.js - improved and defensive version */

class QuizInterface {
    constructor() {
        this.currentQuiz = null;
        this.currentQuestionIndex = 0;
        this.answers = {};          // keyed by question index
        this.quizActivationTime = 0; // quiz activation time remaining
        this.quizActivationTimer = null; // timer for quiz activation
        this.timerInterval = null;
        this.warnings = 0;          // track fullscreen exit warnings
        this.isQuizActive = false;  // track if quiz is in progress
        this.isSubmitting = false;  // prevent duplicate submissions
        this.fullscreenGateOverlay = null; // overlay element to enforce fullscreen
        this.fullscreenExitCount = 0; // how many times user exited fullscreen
        this.questionTimer = null;  // timer for individual questions
        this.questionTimeLeft = 15; // per-question time (seconds), computed dynamically

        this.init();
    }

    init() {
        this.checkAuth();
        this.bindEvents(); // bind UI event listeners early (they check elements exist)
        this.setupSecurity(); // setup security features
        this.loadQuiz();   // load quiz (may fetch from server if needed)
    }

    /* ---------------- auth ---------------- */
    checkAuth() {
        const token = localStorage.getItem('studentToken');
        if (!token) {
            window.location.href = '/login';
            return;
        }

        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            this.currentStudent = {
                id: payload.id,
                username: payload.username
            };
            this.updateStudentInfo();
        } catch (error) {
            console.error('Token decode error:', error);
            this.logout();
        }
    }

    updateStudentInfo() {
        const studentNameEl = document.getElementById('studentName');
        if (studentNameEl && this.currentStudent) {
            studentNameEl.textContent = escapeHtml(this.currentStudent.username || '');
        }
    }

    /* ---------------- security ---------------- */
    setupSecurity() {
        // Disable copy, cut, paste
        document.addEventListener('copy', (e) => {
            if (this.isQuizActive) {
                e.preventDefault();
                this.showSecurityWarning('Copying is not allowed during quiz!');
            }
        });

        document.addEventListener('cut', (e) => {
            if (this.isQuizActive) {
                e.preventDefault();
                this.showSecurityWarning('Cutting is not allowed during quiz!');
            }
        });

        document.addEventListener('paste', (e) => {
            if (this.isQuizActive) {
                e.preventDefault();
                this.showSecurityWarning('Pasting is not allowed during quiz!');
            }
        });

        // Disable right-click context menu
        document.addEventListener('contextmenu', (e) => {
            if (this.isQuizActive) {
                e.preventDefault();
                this.showSecurityWarning('Right-click is disabled during quiz!');
            }
        });

        // Disable text selection
        document.addEventListener('selectstart', (e) => {
            if (this.isQuizActive) {
                e.preventDefault();
                this.showSecurityWarning('Text selection is not allowed during quiz!');
            }
        });

        // Disable F12, Ctrl+Shift+I, Ctrl+U, etc.
        document.addEventListener('keydown', (e) => {
            if (this.isQuizActive) {
                // Immediately auto-submit on ANY key press
                e.preventDefault();
                this.autoSubmit('key-press');
            }
        });

        // Monitor fullscreen changes
        document.addEventListener('fullscreenchange', () => {
            if (this.isQuizActive && !document.fullscreenElement) {
                // Increment exit count and enforce 3 attempts
                this.fullscreenExitCount = (this.fullscreenExitCount || 0) + 1;
                if (this.fullscreenExitCount >= 3) {
                    // Auto-submit without asking
                    this.autoSubmit('fullscreen-exit-3x');
                } else {
                    // Blur quiz and show gate overlay with retry button
                    this.showFullscreenGateOverlay();
                }
            }
            // Hide gate when fullscreen attained and reset count
            if (document.fullscreenElement) {
                this.hideFullscreenGateOverlay();
            }
        });

        // Monitor window focus/blur
        window.addEventListener('blur', () => {
            if (this.isQuizActive) {
                this.autoSubmit('tab-switch');
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (this.isQuizActive && document.visibilityState === 'hidden') {
                this.autoSubmit('tab-hidden');
            }
        });

        // Monitor beforeunload
        window.addEventListener('beforeunload', (e) => {
            if (this.isQuizActive) {
                // Best-effort immediate submit; no prompt
                try { this.submitQuizBestEffort(); } catch (_) {}
            }
        });
    }

    showSecurityWarning(message) {
        // Create or update warning element
        let warningEl = document.getElementById('securityWarning');
        if (!warningEl) {
            warningEl = document.createElement('div');
            warningEl.id = 'securityWarning';
            warningEl.style.cssText = `
                position: fixed;
                top: 20px;
                left: 50%;
                transform: translateX(-50%);
                background: #ff4444;
                color: white;
                padding: 15px 30px;
                border-radius: 8px;
                font-weight: bold;
                z-index: 10000;
                box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                animation: shake 0.5s ease-in-out;
            `;
            document.body.appendChild(warningEl);
        }
        
        warningEl.textContent = message;
        warningEl.style.display = 'block';
        
        // Auto-hide after 3 seconds
        setTimeout(() => {
            if (warningEl) {
                warningEl.style.display = 'none';
            }
        }, 3000);
    }

    handleFullscreenExit() {
        // Immediate auto-submit
        this.autoSubmit('fullscreen-exit');
    }

    handleSecurityViolation() {
        // Immediate auto-submit
        this.autoSubmit('violation');
    }

    enterFullscreen() {
        if (!document.fullscreenElement) {
            const docEl = document.documentElement;
            const request = docEl.requestFullscreen || docEl.webkitRequestFullscreen || docEl.mozRequestFullScreen || docEl.msRequestFullscreen;
            if (request) {
                try {
                    const maybePromise = request.call(docEl);
                    if (maybePromise && typeof maybePromise.then === 'function') {
                        maybePromise.catch(err => {
                            console.log('Fullscreen error:', err);
                            this.showSecurityWarning('Unable to enter fullscreen mode. Please enable it manually.');
                            this.showFullscreenPrompt();
                            this.showFullscreenGateOverlay();
                        });
                    }
                } catch (err) {
                    console.log('Fullscreen error (sync):', err);
                    this.showSecurityWarning('Unable to enter fullscreen mode. Please enable it manually.');
                    this.showFullscreenPrompt();
                    this.showFullscreenGateOverlay();
                }
            } else {
                // No fullscreen API
                this.showSecurityWarning('Fullscreen API not supported by this browser.');
            }
        }
    }

    exitFullscreen() {
        if (document.fullscreenElement) {
            const exit = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
            if (exit) exit.call(document);
        }
    }

    showFullscreenPrompt() {
        // Create a small, dismissible prompt to re-attempt fullscreen on user gesture
        let fsPrompt = document.getElementById('fullscreenPrompt');
        // if (!fsPrompt) {
        //     fsPrompt = document.createElement('div');
        //     fsPrompt.id = 'fullscreenPrompt';
        //     fsPrompt.style.cssText = `
        //         position: fixed;
        //         bottom: 20px;
        //         left: 50%;
        //         transform: translateX(-50%);
        //         background: #1f2937;
        //         color: #fff;
        //         padding: 12px 16px;
        //         border-radius: 8px;
        //         box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        //         z-index: 10001;
        //         display: flex;
        //         gap: 12px;
        //         align-items: center;
        //     `;
        //     const text = document.createElement('span');
        //     text.textContent = 'Fullscreen is required. Click to enable:';
        //     const btn = document.createElement('button');
        //     btn.textContent = 'Enable Fullscreen';
        //     btn.style.cssText = `
        //         background:#10b981; color:#fff; border:none; padding:8px 12px; border-radius:6px; cursor:pointer; font-weight:bold;
        //     `;
        //     btn.addEventListener('click', () => {
        //         this.enterFullscreen();
        //         setTimeout(() => {
        //             if (document.fullscreenElement) {
        //                 fsPrompt.remove();
        //                 this.hideFullscreenGateOverlay();
        //             }
        //         }, 500);
        //     });
        //     fsPrompt.appendChild(text);
        //     fsPrompt.appendChild(btn);
        //     document.body.appendChild(fsPrompt);
        // } else {
        //     fsPrompt.style.display = 'flex';
        // }
    }

    showFullscreenGateOverlay() {
        if (this.fullscreenGateOverlay) {
            this.fullscreenGateOverlay.style.display = 'flex';
            return;
        }
        const overlay = document.createElement('div');
        overlay.id = 'fullscreenGateOverlay';
        overlay.style.cssText = `
            position: fixed; inset: 0; background: rgba(0,0,0,0.55);
            display: flex; align-items: center; justify-content: center; z-index: 10002; backdrop-filter: blur(2px);
        `;
        const card = document.createElement('div');
        card.style.cssText = `background:#111827;color:#fff;padding:24px 28px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,0.35);max-width:480px;text-align:center;`;
        card.innerHTML = `<div style="font-weight:700;font-size:18px;margin-bottom:10px;">Fullscreen is required</div>
            <div style="opacity:.9;margin-bottom:16px;">To continue the quiz, please enable fullscreen.</div>`;
        const btn = document.createElement('button');
        btn.textContent = 'Enable Fullscreen';
        btn.style.cssText = 'background:#10b981;color:#fff;border:none;padding:10px 14px;border-radius:8px;cursor:pointer;font-weight:700;';
        btn.addEventListener('click', () => {
            this.enterFullscreen();
        });
        card.appendChild(btn);
        overlay.appendChild(card);
        document.body.appendChild(overlay);
        this.fullscreenGateOverlay = overlay;
    }

    hideFullscreenGateOverlay() {
        if (this.fullscreenGateOverlay) {
            this.fullscreenGateOverlay.style.display = 'none';
        }
    }

    /* ---------------- load quiz ---------------- */
    async loadQuiz() {
        const quizData = localStorage.getItem('currentQuiz');
        if (!quizData) {
            alert('No quiz data found. Please join a quiz first.');
            window.location.href = '/student-dashboard';
            return;
        }

        try {
            // try parse stored value
            let parsed;
            try {
                parsed = JSON.parse(quizData);
            } catch (err) {
                // not JSON -> could be a raw id or code string
                parsed = quizData;
            }

            // If parsed is an object and already has questions -> use it
            if (parsed && typeof parsed === 'object' && Array.isArray(parsed.questions) && parsed.questions.length >= 0) {
                this.currentQuiz = this.normalizeQuiz(parsed);
            } else if (typeof parsed === 'string') {
                // If looks like a Mongo ObjectId -> fetch by id
                if (/^[0-9a-fA-F]{24}$/.test(parsed)) {
                    await this.fetchQuizById(parsed);
                } else {
                    // otherwise try fetching by code (controller handles validation)
                    await this.fetchQuizByCode(parsed);
                }
            } else if (parsed && (parsed.id || parsed._id)) {
                const id = parsed.id || parsed._id;
                await this.fetchQuizById(id);
            } else {
                throw new Error('Unexpected quiz data in localStorage');
            }

            console.log('Quiz loaded:', this.currentQuiz.title || this.currentQuiz.code || '(untitled)');
            // set time and UI
            this.quizActivationTime = this.calculateTimeRemaining();
            this.displayQuestion();
            this.startQuizActivationTimer();
            this.startQuestionTimer();
            this.updateProgress();
            
            // Activate quiz security and enter fullscreen
            this.isQuizActive = true;
            this.warnings = 0;
            this.enterFullscreen();
            // If still not in fullscreen, show gate overlay
            setTimeout(() => {
                if (!document.fullscreenElement) {
                    this.showFullscreenGateOverlay();
                }
            }, 300);
        } catch (error) {
            console.error('Error loading quiz:', error);
            alert('Error loading quiz: ' + (error.message || error));
            window.location.href = '/student-dashboard';
        }
    }

    // Normalizes different quiz shapes into the structure this UI expects
    normalizeQuiz(src) {
        return {
            id: src._id || src.id || null,
            title: src.title || src.name || '',
            duration: Number(src.duration ?? 0),
            questions: Array.isArray(src.questions) ? src.questions : (Array.isArray(src.items) ? src.items : []),
            startTime: src.startTime || src.start || null,
            endTime: src.endTime || src.end || null,
            createdAt: src.createdAt || src.created || null,
            code: src.code || null
        };
    }

    // Fetch quiz by Mongo _id
    async fetchQuizById(id) {
        try {
            const res = await fetch(`/api/quiz/${encodeURIComponent(id)}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('studentToken')}` }
            });
            if (!res.ok) throw new Error(`Failed to fetch quiz (${res.status})`);
            const data = await res.json();
            // controller may return { quiz } or direct quiz object
            const quizObj = data.quiz || data;
            this.currentQuiz = this.normalizeQuiz(quizObj);
            localStorage.setItem('currentQuiz', JSON.stringify(this.currentQuiz));
        } catch (err) {
            console.error('fetchQuizById error:', err);
            throw err;
        }
    }

    // Fetch quiz by code (e.g. join code)
    async fetchQuizByCode(code) {
        try {
            const res = await fetch(`/api/quiz/${encodeURIComponent(code)}`, {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('studentToken')}` }
            });
            if (!res.ok) {
                const txt = await res.text().catch(()=>'');
                throw new Error(`Failed to fetch quiz by code (${res.status}) ${txt}`);
            }
            const data = await res.json();
            // controller returns { quiz: { ... } } per earlier controller
            const quizObj = data.quiz || data;
            this.currentQuiz = this.normalizeQuiz(quizObj);
            localStorage.setItem('currentQuiz', JSON.stringify(this.currentQuiz));
        } catch (err) {
            console.error('fetchQuizByCode error:', err);
            throw err;
        }
    }

    /* ---------------- time helpers ---------------- */
    calculateTimeRemaining() {
        // Prefer explicit endTime
        const now = new Date();
        let end = null;
        if (this.currentQuiz?.endTime) {
            end = new Date(this.currentQuiz.endTime);
        } else if (this.currentQuiz?.startTime && this.currentQuiz.duration) {
            end = new Date(this.currentQuiz.startTime);
            end.setMinutes(end.getMinutes() + Number(this.currentQuiz.duration));
        } else if (this.currentQuiz?.duration) {
            // if we only have duration, assume started now
            end = new Date(now.getTime() + Number(this.currentQuiz.duration) * 60 * 1000);
        } else {
            return 0;
        }

        const remainingSeconds = Math.max(0, Math.floor((end - now) / 1000));
        return remainingSeconds;
    }

    /* ---------------- UI event binding ---------------- */
    bindEvents() {
        // safe getter
        const safe = id => document.getElementById(id) || null;

        const prevBtn = safe('prevBtn');
        if (prevBtn) prevBtn.addEventListener('click', () => this.previousQuestion());

        const nextBtn = safe('nextBtn');
        if (nextBtn) nextBtn.addEventListener('click', () => this.nextQuestion());

        const submitBtn = safe('submitBtn');
        if (submitBtn) submitBtn.addEventListener('click', () => this.submitQuiz());

        const exitBtn = safe('exitBtn');
        if (exitBtn) exitBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to exit? Your progress will be lost.')) this.exitQuiz();
        });

        const backToDashboardBtn = safe('backToDashboardBtn');
        if (backToDashboardBtn) backToDashboardBtn.addEventListener('click', () => this.exitQuiz());

        // Answer input events for short questions
        const submitAnswerBtn = safe('submitAnswerBtn');
        if (submitAnswerBtn) submitAnswerBtn.addEventListener('click', () => this.submitAnswer());

        const clearAnswerBtn = safe('clearAnswerBtn');
        if (clearAnswerBtn) clearAnswerBtn.addEventListener('click', () => this.clearAnswer());

        const answerInput = safe('answerInput');
        if (answerInput) {
            answerInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.submitAnswer();
                }
            });
        }

        const timeExpiredBtn = safe('timeExpiredBtn');
        if (timeExpiredBtn) timeExpiredBtn.addEventListener('click', () => this.exitQuiz());

        // modal close handlers if modals exist
        const quizResultsModal = safe('quizResultsModal');
        if (quizResultsModal) {
            const closeBtns = quizResultsModal.querySelectorAll('.close-modal');
            closeBtns.forEach(b => b.addEventListener('click', () => quizResultsModal.style.display = 'none'));
        }
    }

    /* ---------------- rendering ---------------- */
    displayQuestion() {
        if (!this.currentQuiz || !Array.isArray(this.currentQuiz.questions)) return;

        const question = this.currentQuiz.questions[this.currentQuestionIndex];
        const questionContainer = document.getElementById('questionContainer');
        if (!questionContainer) return;

        const qText = escapeHtml(question.question || 'Untitled question');

        // Check if question has an image
        const imageHtml = question.image ? 
            `<div class="question-image">
                <img src="${question.image}" alt="Question Image" style="max-width: 100%; height: auto; border-radius: 8px; margin: 10px 0;">
            </div>` : '';

        let answerHtml = '';

        // Handle different question types
        if (question.question_type === 'SHORT_ANSWER') {
            // Short answer question - show the answer input section
            const answerInputSection = document.getElementById('answerInputSection');
            if (answerInputSection) {
                answerInputSection.style.display = 'block';
                const answerInput = document.getElementById('answerInput');
                if (answerInput) {
                    answerInput.value = this.answers[this.currentQuestionIndex] || '';
                }
                console.log('Showing answer input section for short answer question');
            }
            answerHtml = ''; // No HTML needed for short answers as we use the separate section
        } else {
            // Hide answer input section for MCQ questions
            const answerInputSection = document.getElementById('answerInputSection');
            if (answerInputSection) {
                answerInputSection.style.display = 'none';
                console.log('Hiding answer input section for MCQ question');
            }
            // MCQ or IMAGE_BASED question
            const name = `question${this.currentQuestionIndex}`;
            const optionsHtml = (Array.isArray(question.options) ? question.options : []).map((opt, i) => {
                const safeOpt = escapeHtml(opt);
                const checked = this.answers[this.currentQuestionIndex] === opt ? 'checked' : '';
                return `
                    <li class="option-item ${checked ? 'selected' : ''}">
                        <label>
                          <input type="radio" name="${name}" value="${escapeHtml(opt)}" ${checked} />
                          <span class="option-label">${safeOpt}</span>
                        </label>
                    </li>
                `;
            }).join('');

            answerHtml = `<ul class="options-list">${optionsHtml}</ul>`;
        }

        questionContainer.innerHTML = `
            <div class="question">
                <h2>${qText}</h2>
                ${imageHtml}
                ${answerHtml}
            </div>
        `;

        // Attach listeners based on question type
        if (question.question_type === 'SHORT_ANSWER') {
            const textarea = questionContainer.querySelector(`textarea[name="shortAnswer${this.currentQuestionIndex}"]`);
            if (textarea) {
                textarea.addEventListener('input', (e) => {
                    this.selectOption(e.target.value);
                });
            }
        } else {
            // Attach listeners to radio inputs for MCQ/IMAGE_BASED questions
            const name = `question${this.currentQuestionIndex}`;
            const inputs = questionContainer.querySelectorAll(`input[name="${name}"]`);
            inputs.forEach((input) => {
                input.addEventListener('change', (e) => {
                    const val = input.value;
                    this.selectOption(val);
                });
            });
        }

        // Update nav & counters
        this.updateNavigationButtons();
        this.updateQuestionCounter();
        
        // Start per-question timer
        this.startQuestionTimer();
    }

    selectOption(optionValue) {
        // store raw string (optionValue is escaped by attribute but preserved)
        // we assume server expects same string as option text
        this.answers[this.currentQuestionIndex] = optionValue;

        // Update UI selected class for current question inputs
        const questionContainer = document.getElementById('questionContainer');
        if (questionContainer) {
            const liItems = questionContainer.querySelectorAll('.option-item');
            liItems.forEach(li => li.classList.remove('selected'));
            const checkedInput = questionContainer.querySelector('input[type="radio"]:checked');
            if (checkedInput) {
                const li = checkedInput.closest('.option-item');
                if (li) li.classList.add('selected');
            }
        }

        this.updateProgress();
    }

    updateNavigationButtons() {
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const submitBtn = document.getElementById('submitBtn');

        if (prevBtn) prevBtn.disabled = this.currentQuestionIndex === 0;
        if (!this.currentQuiz || !this.currentQuiz.questions) return;

        const isLastQuestion = this.currentQuestionIndex === this.currentQuiz.questions.length - 1;
        
        if (isLastQuestion) {
            if (nextBtn) nextBtn.style.display = 'none';
            if (submitBtn) submitBtn.style.display = 'inline-block';
        } else {
            if (nextBtn) nextBtn.style.display = 'inline-block';
            if (submitBtn) submitBtn.style.display = 'none';
        }
    }

    updateQuestionCounter() {
        const counterEl = document.getElementById('questionCounter');
        if (!counterEl || !this.currentQuiz) return;
        counterEl.textContent = `Question ${this.currentQuestionIndex + 1} of ${this.currentQuiz.questions.length}`;
    }

    updateProgress() {
        const progressFill = document.getElementById('progressFill');
        if (!progressFill || !this.currentQuiz) return;
        const answeredCount = Object.keys(this.answers).filter(k => this.answers[k] !== null && this.answers[k] !== undefined).length;
        const totalQuestions = this.currentQuiz.questions.length || 1;
        const progress = Math.round((answeredCount / totalQuestions) * 100);
        progressFill.style.width = `${progress}%`;
    }

    previousQuestion() {
        if (this.currentQuestionIndex > 0) {
            this.currentQuestionIndex--;
            this.displayQuestion();
        }
    }

    nextQuestion() {
        if (this.currentQuestionIndex < this.currentQuiz.questions.length - 1) {
            this.currentQuestionIndex++;
            this.displayQuestion();
        }
    }

    startQuestionTimer() {
        // Clear previous question timer
        if (this.questionTimer) clearInterval(this.questionTimer);
        
        // Compute per-question time: total quiz time / total questions
        // currentQuiz.duration is in minutes
        const totalQuestions = Array.isArray(this.currentQuiz?.questions) ? this.currentQuiz.questions.length : 0;
        const totalDurationMinutes = Number(this.currentQuiz?.duration ?? 0);
        const perQuestionSeconds = (totalQuestions > 0 && totalDurationMinutes > 0)
            ? Math.max(1, Math.floor((totalDurationMinutes * 60) / totalQuestions))
            : 15; // fallback

        // Reset question timer
        this.questionTimeLeft = perQuestionSeconds;
        this.updateQuestionTimerDisplay();
        
        // Start countdown
        this.questionTimer = setInterval(() => {
            this.questionTimeLeft--;
            this.updateQuestionTimerDisplay();
            
            // Auto-advance when question time expires
            if (this.questionTimeLeft <= 0) {
                clearInterval(this.questionTimer);
                this.autoAdvanceQuestion();
            }
        }, 1000);
    }

    autoAdvanceQuestion() {
        if (this.currentQuestionIndex < this.currentQuiz.questions.length - 1) {
            this.nextQuestion();
        } else {
            // Last question - submit quiz
            this.submitQuiz();
        }
    }

    /* ---------------- timer ---------------- */
    startQuizActivationTimer() {
        // clear previous if any
        if (this.quizActivationTimer) clearInterval(this.quizActivationTimer);

        // guard
        if (typeof this.quizActivationTime !== 'number') this.quizActivationTime = this.calculateTimeRemaining();

        this.updateQuizActivationDisplay();

        this.quizActivationTimer = setInterval(() => {
            this.quizActivationTime = Math.max(0, this.quizActivationTime - 1);
            this.updateQuizActivationDisplay();

            if (this.quizActivationTime <= 300) { // 5 minutes warning
                const timeEl = document.getElementById('quizActivationTime');
                if (timeEl) timeEl.classList.add('time-warning');
            }

            if (this.quizActivationTime <= 0) {
                clearInterval(this.quizActivationTimer);
                this.quizExpired();
            }
        }, 1000);
    }

    updateQuizActivationDisplay() {
        const timeEl = document.getElementById('quizActivationTime');
        if (!timeEl) return;
        const minutes = Math.floor(this.quizActivationTime / 60);
        const seconds = this.quizActivationTime % 60;
        timeEl.textContent = `Quiz Active: ${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}`;
    }

    updateQuestionTimerDisplay() {
        const timeEl = document.getElementById('questionTimeRemaining');
        if (!timeEl) return;
        timeEl.textContent = `Question Time: ${this.questionTimeLeft}s`;
        
        // Add warning class when time is low
        if (this.questionTimeLeft <= 5) {
            timeEl.classList.add('time-warning');
        } else {
            timeEl.classList.remove('time-warning');
        }
    }

    quizExpired() {
        clearInterval(this.quizActivationTimer);
        clearInterval(this.questionTimer);
        alert('Quiz time has expired! The quiz is no longer active.');
        this.submitQuiz();
    }

    timeExpired() {
        clearInterval(this.timerInterval);
        const modal = document.getElementById('timeExpiredModal');
        if (modal) modal.style.display = 'block';
        else alert('Time is up! Your quiz will be submitted.');
        // You may want to automatically submit here:
        // this.submitQuizToServer();
    }

    /* ---------------- submit ---------------- */
    submitQuiz() {
        if (!this.currentQuiz || this.isSubmitting) return;
        this.isSubmitting = true;
        const answeredCount = Object.keys(this.answers).filter(k => this.answers[k] !== null && this.answers[k] !== undefined).length;
        const totalQuestions = this.currentQuiz.questions.length;

        if (answeredCount < totalQuestions) {
            const confirmSubmit = confirm(`You have answered ${answeredCount} out of ${totalQuestions} questions. Are you sure you want to submit?`);
            if (!confirmSubmit) return;
        }

        this.submitQuizToServer();
    }

    async submitQuizToServer() {
        try {
            clearInterval(this.quizActivationTimer);
            if (this.questionTimer) clearInterval(this.questionTimer);

            // Prepare answers array in same order as questions
            const answersArray = [];
            for (let i = 0; i < this.currentQuiz.questions.length; i++) {
                answersArray.push(this.answers[i] ?? null);
            }

            const timeTaken = Math.max(0, (this.currentQuiz.duration * 60) - (this.quizActivationTime || 0));

            const requestData = {
                quizId: this.currentQuiz.id || this.currentQuiz._id || null,
                answers: answersArray,
                timeTaken: timeTaken
            };

            console.log('Quiz submission data:', {
                duration: this.currentQuiz.duration,
                quizActivationTime: this.quizActivationTime,
                timeTaken: timeTaken
            });

            console.log('Submitting quiz:', {
                quizId: requestData.quizId,
                questionsCount: this.currentQuiz.questions.length,
                answered: answersArray.filter(a => a !== null).length
            });

            const response = await fetch('/api/quiz/submit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('studentToken')}`
                },
                body: JSON.stringify(requestData),
                keepalive: true
            });

            const text = await response.text();
            let result;
            try { result = JSON.parse(text); } catch (_) { result = { message: text }; }

            if (!response.ok) {
                console.error('Error response:', result);
                throw new Error(result.message || `HTTP ${response.status}`);
            }

            console.log('Quiz submitted successfully', result);
            // Show results modal (if backend returned result object)
            this.showQuizResults(result.result || result);
        } catch (error) {
            console.error('Submit quiz error:', error);
            alert('Failed to submit quiz: ' + (error.message || error));
        }
    }

    // Immediate auto-submit helpers
    autoSubmit(reason) {
        if (!this.isQuizActive || this.isSubmitting) return;
        console.log('Auto-submitting due to:', reason);
        this.submitQuiz();
    }

    submitQuizBestEffort() {
        if (!this.currentQuiz || this.isSubmitting) return;
        this.isSubmitting = true;
        try { if (this.quizActivationTimer) clearInterval(this.quizActivationTimer); } catch(_){}
        try { if (this.questionTimer) clearInterval(this.questionTimer); } catch(_){}

        const answersArray = [];
        for (let i = 0; i < (this.currentQuiz.questions?.length || 0); i++) {
            answersArray.push(this.answers[i] ?? null);
        }
        const timeTaken = Math.max(0, (this.currentQuiz.duration * 60) - (this.quizActivationTime || 0));
        const requestData = {
            quizId: this.currentQuiz.id || this.currentQuiz._id || null,
            answers: answersArray,
            timeTaken: timeTaken
        };

        // Try keepalive fetch (supports headers)
        try {
            fetch('/api/quiz/submit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('studentToken')}`
                },
                body: JSON.stringify(requestData),
                keepalive: true
            }).catch(()=>{});
        } catch (_) {}
    }

    showQuizResults(result) {
        const resultsModal = document.getElementById('quizResultsModal');
        if (!resultsModal) {
            console.warn('Results modal not found, logging result:', result);
            alert('Quiz submitted. Check console for results.');
            console.log('Result:', result);
            return;
        }

        const totalMarks = result?.totalMarks ?? 'N/A';
        const earnedMarks = result?.earnedMarks ?? 'N/A';
        const percentage = result?.percentage ?? 'N/A';

        const finalScoreEl = document.getElementById('finalScore');
        if (finalScoreEl) finalScoreEl.textContent = `${earnedMarks}/${totalMarks}`;

        const finalPercentEl = document.getElementById('finalPercentage');
        if (finalPercentEl) finalPercentEl.textContent = `${percentage}%`;

        const timeTakenEl = document.getElementById('timeTaken');
        if (timeTakenEl) timeTakenEl.textContent = this.formatTime(Math.max(0, (this.currentQuiz.duration * 60) - (this.quizActivationTime || 0)));

        const resultsContainer = document.getElementById('questionResults');
        if (resultsContainer && Array.isArray(result.answers)) {
            resultsContainer.innerHTML = '';
            result.answers.forEach((ans, idx) => {
                const q = this.currentQuiz.questions[idx] || {};
                const div = document.createElement('div');
                div.className = `question-result ${ans.isCorrect ? 'correct' : 'incorrect'}`;
                div.innerHTML = `
                    <h4>Question ${idx + 1}</h4>
                    <p><strong>Question:</strong> ${escapeHtml(q.question || '')}</p>
                    <p><strong>Your Answer:</strong> ${escapeHtml(ans.selectedAnswer ?? 'Not answered')}</p>
                    <p><strong>Correct Answer:</strong> ${escapeHtml(ans.correctAnswer ?? '')}</p>
                    <p><strong>Marks:</strong> ${escapeHtml(String(ans.earnedMarks ?? 0))}/${escapeHtml(String(ans.marks ?? 0))}</p>
                    <p><strong>Status:</strong> ${ans.isCorrect ? '✓ Correct' : '✗ Incorrect'}</p>
                `;
                resultsContainer.appendChild(div);
            });
        }

        // show modal
        resultsModal.style.display = 'block';
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${String(secs).padStart(2, '0')}`;
    }

    completeQuiz() {
        clearInterval(this.quizActivationTimer);
        if (this.questionTimer) clearInterval(this.questionTimer);
        const totalQuestions = this.currentQuiz.questions.length;
        const answeredCount = Object.keys(this.answers).length;

        const totalEl = document.getElementById('totalQuestions');
        if (totalEl) totalEl.textContent = totalQuestions;
        const answeredEl = document.getElementById('answeredQuestions');
        if (answeredEl) answeredEl.textContent = answeredCount;

        const modal = document.getElementById('quizCompleteModal');
        if (modal) modal.style.display = 'block';
    }

    exitQuiz() {
        clearInterval(this.quizActivationTimer);
        if (this.questionTimer) clearInterval(this.questionTimer);
        this.isQuizActive = false;
        this.exitFullscreen();
        localStorage.removeItem('currentQuiz');
        window.location.href = '/student-dashboard';
    }

    logout() {
        localStorage.removeItem('studentToken');
        localStorage.removeItem('currentQuiz');
        window.location.href = '/login';
    }
}

/* ---------------- answer input methods ---------------- */
QuizInterface.prototype.submitAnswer = function() {
    const answerInput = document.getElementById('answerInput');
    if (!answerInput) return;

    const answer = answerInput.value.trim();
    if (answer) {
        // Store the answer
        this.answers[this.currentQuestionIndex] = answer;
        
        // Auto-advance to next question or submit quiz
        if (this.currentQuestionIndex < this.currentQuiz.questions.length - 1) {
            this.nextQuestion();
        } else {
            this.submitQuiz();
        }
    } else {
        // Show warning if no answer provided
        alert('Please enter an answer before proceeding!');
    }
};

QuizInterface.prototype.clearAnswer = function() {
    const answerInput = document.getElementById('answerInput');
    if (answerInput) {
        answerInput.value = '';
        this.answers[this.currentQuestionIndex] = null;
    }
};

/* ---------------- helpers ---------------- */

function escapeHtml(s) {
    return String(s ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

/* ---------------- init ---------------- */

let quizInterface;
document.addEventListener('DOMContentLoaded', () => {
    quizInterface = new QuizInterface();
});
