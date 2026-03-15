class StudentDashboard {
    constructor() {
        this.currentStudent = null;
        this.init();
    }

    init() {
        this.checkAuth();
        this.bindEvents();
        this.loadQuizHistory();
    }

    checkAuth() {
        const token = localStorage.getItem('studentToken');
        if (!token) {
            window.location.href = '/login';
            return;
        }

        // Decode token to get student info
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
            studentNameEl.textContent = `Welcome, ${this.currentStudent.username}`;
        }
    }

    bindEvents() {
        // Join quiz form
        document.getElementById('joinQuizForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.joinQuiz();
        });

        // Logout button
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.logout();
        });

        // Quiz code input formatting
        document.getElementById('quizCode').addEventListener('input', (e) => {
            // Only allow numbers
            e.target.value = e.target.value.replace(/\D/g, '');
            
            // Auto-format as 6 digits
            if (e.target.value.length > 6) {
                e.target.value = e.target.value.slice(0, 6);
            }
        });
    }

    async joinQuiz() {
        const form = document.getElementById('joinQuizForm');
        const formData = new FormData(form);
        const quizCode = formData.get('code');

        // Validate quiz code
        if (!quizCode || quizCode.length !== 6) {
            this.showError('Invalid Quiz Code', 'Please enter a valid 6-digit quiz code.');
            return;
        }

        try {
            const response = await fetch('/api/quiz/join', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('studentToken')}`
                },
                body: JSON.stringify({ code: quizCode })
            });

            const result = await response.json();

            if (response.ok) {
                // Store quiz data and redirect to quiz page
                localStorage.setItem('currentQuiz', JSON.stringify(result.quiz));
                window.location.href = '/quiz';
            } else {
                this.showError('Quiz Join Failed', result.message);
            }
        } catch (error) {
            console.error('Join quiz error:', error);
            this.showError('Connection Error', 'Failed to connect to server. Please try again.');
        }
    }

    async loadQuizHistory() {
        try {
            const response = await fetch('/api/quiz/history', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('studentToken')}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.displayQuizHistory(data.results);
            } else {
                console.error('Failed to load quiz history');
            }
        } catch (error) {
            console.error('Load quiz history error:', error);
        }
    }

    displayQuizHistory(results) {
        const recentQuizzesList = document.getElementById('recentQuizzesList');
        
        if (results.length === 0) {
            recentQuizzesList.innerHTML = '<p style="text-align: center; color: #718096;">No quizzes attempted yet.</p>';
            return;
        }

        recentQuizzesList.innerHTML = results.map(result => `
            <div class="quiz-history-item">
                <div class="quiz-title">${result.quiz.title}</div>
                <div class="quiz-score">
                <span class="percentage">${result.percentage}%</span>
                </div>
                <div class="quiz-meta">
                    <span>Code: ${result.quiz.code}</span>
                    <span>Completed: ${new Date(result.completedAt).toLocaleDateString()}</span>
                    <span class="score">Attempted Questions: ${result.earnedMarks}/${result.totalMarks}</span>
                    <span>Time: ${Math.floor(result.timeTaken / 60)}:${(result.timeTaken % 60).toString().padStart(2, '0')}</span>
                </div>
            </div>
        `).join('');
    }

    showError(title, message) {
        document.getElementById('errorTitle').textContent = title;
        document.getElementById('errorMessage').textContent = message;
        document.getElementById('errorModal').style.display = 'block';
    }

    logout() {
        localStorage.removeItem('studentToken');
        localStorage.removeItem('currentQuiz');
        window.location.href = '/login';
    }
}

// Global function to close error modal
function closeErrorModal() {
    document.getElementById('errorModal').style.display = 'none';
}

// Initialize dashboard when page loads
let studentDashboard;
document.addEventListener('DOMContentLoaded', () => {
    studentDashboard = new StudentDashboard();
});
