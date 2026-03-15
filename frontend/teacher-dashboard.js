class TeacherDashboard {
    constructor() {
        this.currentTeacher = null;
        this.viewQuizResults = this.viewQuizResults.bind(this);
    }

    init() {
        this.checkAuth();
        this.bindEvents();
        this.initUIEnhancements();
        this.loadQuizzes();
    }

    checkAuth() {
        const token = localStorage.getItem('teacherToken');
        if (!token) {
            window.location.href = '/login';
            return;
        }

        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            this.currentTeacher = {
                id: payload.id,
                username: payload.username,
                firstName: payload.firstName
            };
            this.updateWelcomeMessage();
        } catch (error) {
            console.error('Token decode error:', error);
            this.logout();
        }
    }

    updateWelcomeMessage() {
        const welcomeEl = document.getElementById('welcomeMessage');
        if (welcomeEl && this.currentTeacher) {
            welcomeEl.innerHTML = `Welcome back, <strong>${this.currentTeacher.firstName}</strong>! Manage your quizzes and track student progress.`;
        }
    }

    bindEvents() {
        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.logout();
            });
        }

        // Modal close button and overlay click / ESC
        const modal = document.getElementById('resultsModal');
        const modalClose = document.getElementById('resultsModalClose');

        if (modalClose) {
            modalClose.addEventListener('click', () => {
                modal.classList.remove('active');
            });
        }

        // click outside modal-content to close
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        }

        // Escape key closes modal
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
                modal.classList.remove('active');
            }
        });
    }

    initUIEnhancements() {
        // Mobile menu toggle
        const hamburger = document.getElementById('hamburger');
        const navMenu = document.getElementById('nav-menu');
        if (hamburger) {
            hamburger.addEventListener('click', () => {
                hamburger.classList.toggle('active');
                navMenu.classList.toggle('active');
            });
        }

        // Navbar scroll effect
        const navbar = document.getElementById('navbar');
        if (navbar) {
            window.addEventListener('scroll', function() {
                if (window.scrollY > 50) {
                    navbar.classList.add('scrolled');
                } else {
                    navbar.classList.remove('scrolled');
                }
            });
        }

        // Back to top button
        const backToTop = document.getElementById('back-to-top');
        if (backToTop) {
            window.addEventListener('scroll', function() {
                if (window.scrollY > 500) {
                    backToTop.classList.add('visible');
                } else {
                    backToTop.classList.remove('visible');
                }
            });
            backToTop.addEventListener('click', function(e) {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }
        
        // Scroll reveal animations for static elements
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                }
            });
        }, { threshold: 0.1 });

        document.querySelectorAll('.scroll-reveal').forEach(el => observer.observe(el));
    }

    async loadQuizzes() {
        const quizzesList = document.getElementById('quizzesList');
        const quizLoading = document.getElementById('quizLoading');

        try {
            const response = await fetch('/api/quiz/teacher', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('teacherToken')}`
                }
            });

            if (!response.ok) throw new Error('Failed to fetch quizzes');
            
            const result = await response.json();
            if (quizLoading) quizLoading.style.display = 'none';
            this.displayQuizzes(result.quizzes);
        } catch (error) {
            console.error('Load quizzes error:', error);
            if (quizzesList) quizzesList.innerHTML = '<p class="section-description">Could not load quizzes. Please try refreshing the page.</p>';
        }
    }

    displayQuizzes(quizzes) {
        const quizzesList = document.getElementById('quizzesList');
        if (!quizzesList) return;

        if (!quizzes || quizzes.length === 0) {
            quizzesList.innerHTML = '<p class="section-description">You haven\'t created any quizzes yet. Click "Create New Quiz" to get started!</p>';
            return;
        }

        // safe question count extraction
        const getQuestionCount = (quiz) => {
            if (typeof quiz.questionCount === 'number') return quiz.questionCount;
            if (Array.isArray(quiz.questions)) return quiz.questions.length;
            return 0;
        };

        quizzesList.innerHTML = quizzes.map(quiz => `
            <div class="quiz-card">
                <h3>${escapeHtml(quiz.title)}</h3>
                <div class="quiz-info">
                    <span><i class="bi bi-qr-code"></i> Code: <strong>${escapeHtml(quiz.code)}</strong></span>
                    <span><i class="bi bi-clock-history"></i> ${escapeHtml(String(quiz.duration))} min</span>
                    <span><i class="bi bi-patch-question-fill"></i> ${getQuestionCount(quiz)} Questions</span>
                    <span><i class="bi bi-calendar-check"></i> ${new Date(quiz.createdAt).toLocaleDateString()}</span>
                </div>
                <!-- removed active & ends as requested -->
                <div class="quiz-actions">
                    <button class="btn btn-primary" onclick="teacherDashboard.viewQuizResults('${quiz._id}', '${escapeJsString(quiz.title)}')">
                       <i class="bi bi-bar-chart-line-fill"></i> View Results
                    </button>
                    <button class="btn btn-secondary" onclick="teacherDashboard.downloadQuizPDF('${quiz._id}', '${escapeJsString(quiz.title)}')">
                       <i class="bi bi-download"></i> Download PDF
                    </button>
                </div>
            </div>
        `).join('');
    }

    async viewQuizResults(quizId, quizTitle) {
        // Modal elements
        const modal = document.getElementById('resultsModal');
        const modalTitle = document.getElementById('resultsModalTitle');
        const modalBody = document.getElementById('resultsModalBody');

        // Defensive check
        if (!modal || !modalTitle || !modalBody) {
            console.warn('Modal DOM elements missing. Falling back to alert.');
            alert(`Requesting results for: ${quizTitle} (ID: ${quizId})`);
            return;
        }

        modalTitle.textContent = `Results for: ${quizTitle}`;
        modalBody.innerHTML = `<p><i class="bi bi-arrow-repeat"></i> Loading results...</p>`;
        modal.classList.add('active');

        try {
            const response = await fetch(`/api/quiz/results/${quizId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('teacherToken')}`
                }
            });

            if (!response.ok) {
                // try to get json/text message from server for debug
                let serverMsg = '';
                try { serverMsg = await response.text(); } catch (_) {}
                throw new Error(`${response.status} ${serverMsg}`);
            }

            const data = await response.json();

            // Backend may return { quiz, statistics, results } or { results: [...] } or array directly
            let resultsArray = [];
            let quizMeta = null;

            if (Array.isArray(data)) {
                resultsArray = data;
            } else if (Array.isArray(data.results)) {
                resultsArray = data.results;
                quizMeta = data.quiz || null;
            } else if (Array.isArray(data.resultsArray)) { // defensive
                resultsArray = data.resultsArray;
                quizMeta = data.quiz || null;
            } else if (data.results === undefined && data.quiz && data.results === undefined && data.results === undefined) {
                // fallback when controller returned { quiz, statistics, results: [] }
                resultsArray = data.results || [];
                quizMeta = data.quiz || null;
            } else {
                resultsArray = data.results || [];
                quizMeta = data.quiz || null;
            }

            if (!resultsArray || resultsArray.length === 0) {
                modalBody.innerHTML = `<p>No student results yet for this quiz.</p>`;
                return;
            }

            // Build rows safely
            const rows = resultsArray.map(r => {
                // Better student name handling
                let studentName = 'Student';
                if (r.student) {
                    studentName = r.student.fullName || 
                                 r.student.firstName + ' ' + r.student.lastName || 
                                 r.student.username || 
                                 r.student.email || 
                                 'Student';
                } else if (r.studentName) {
                    studentName = r.studentName;
                }
                
                const earned = (r.earnedMarks ?? r.earned ?? r.score ?? r.scoreValue ?? 'N/A');
                const total = (r.totalMarks ?? (quizMeta && quizMeta.totalMarks) ?? (r.total ?? 'N/A'));
                const percent = (r.percentage ?? (earned !== 'N/A' && total !== 'N/A' && !isNaN(total) ? Math.round((Number(earned) / Number(total)) * 100) : 'N/A'));
                const date = new Date(r.createdAt || r.completedAt || r.submittedAt || Date.now()).toLocaleString();
                return `
                    <tr>
                        <td>${escapeHtml(String(studentName))}</td>
                        <td>${escapeHtml(String(earned))} / ${escapeHtml(String(total))} (${escapeHtml(String(percent))}%)</td>
                        <td>${escapeHtml(date)}</td>
                    </tr>
                `;
            }).join('');

            modalBody.innerHTML = `
                <div class="results-summary">
                    <p><strong>Quiz:</strong> ${escapeHtml(quizMeta?.title ?? quizTitle)}</p>
                    <p><strong>Attempts:</strong> ${resultsArray.length}</p>
                </div>
                <div class="results-table-wrap">
                    <table class="results-table">
                        <thead>
                            <tr><th>Student</th><th>Score</th><th>Submitted At</th></tr>
                        </thead>
                        <tbody>
                            ${rows}
                        </tbody>
                    </table>
                </div>
            `;

        } catch (error) {
            console.error('Fetch results error:', error);
            modalBody.innerHTML = `<p class="error">❌ Could not load results. ${escapeHtml(error.message)}</p>`;
        }
    }

    async downloadQuizPDF(quizId, quizTitle) {
        try {
            const response = await fetch(`/api/quiz/${quizId}/answers-pdf`, {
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
                a.download = `${quizTitle.replace(/[^a-zA-Z0-9]/g, '_')}_answers.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                const result = await response.json();
                alert('Error: ' + result.message);
            }
        } catch (error) {
            console.error('Download PDF error:', error);
            alert('Failed to download PDF. Please try again.');
        }
    }

    logout() {
        localStorage.removeItem('teacherToken');
        localStorage.removeItem('studentToken'); // Also clear student token for safety
        localStorage.removeItem('currentQuiz');
        window.location.href = '/home'; // Redirect to home page
    }
}

/* ---------- helpers ---------- */

// Basic HTML-escape to avoid injection in table cells / titles
function escapeHtml(str) {
    return String(str)
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

// Escape string used inside inline onclick single-quoted attribute
function escapeJsString(s) {
    if (!s && s !== 0) return '';
    return String(s).replace(/'/g, "\\'").replace(/\n/g, '\\n').replace(/\r/g, '\\r');
}

/* ---------- init ---------- */

let teacherDashboard;
document.addEventListener('DOMContentLoaded', () => {
    teacherDashboard = new TeacherDashboard();
    teacherDashboard.init();
});
