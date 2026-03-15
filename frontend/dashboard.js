class DashboardPage {
    constructor() {
        this.currentUser = null;
        this.userRole = null;
        this.init();
    }

    init() {
        this.checkAuth();
        this.bindEvents();
        this.setupMobileMenu();
    }

    bindEvents() {
        // Mobile menu toggle
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');
        
        if (hamburger) {
            hamburger.addEventListener('click', () => {
                hamburger.classList.toggle('active');
                navMenu.classList.toggle('active');
            });
        }

        // Close mobile menu when clicking on a link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                const hamburger = document.querySelector('.hamburger');
                const navMenu = document.querySelector('.nav-menu');
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }

    setupMobileMenu() {
        // Close mobile menu when clicking outside
        document.addEventListener('click', (e) => {
            const hamburger = document.querySelector('.hamburger');
            const navMenu = document.querySelector('.nav-menu');
            
            if (!hamburger.contains(e.target) && !navMenu.contains(e.target)) {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
            }
        });
    }

    checkAuth() {
        const teacherToken = localStorage.getItem('teacherToken');
        const studentToken = localStorage.getItem('studentToken');

        if (!teacherToken && !studentToken) {
            // Redirect to login if not authenticated
            window.location.href = '/login';
            return;
        }

        if (teacherToken) {
            this.userRole = 'teacher';
            this.currentUser = this.decodeToken(teacherToken);
        } else {
            this.userRole = 'student';
            this.currentUser = this.decodeToken(studentToken);
        }

        this.updateAuthUI();
        this.updateHomeLink();   // ✅ Update Home link dynamically
        this.showDashboard();
        this.loadDashboardData();
    }

    decodeToken(token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload;
        } catch (error) {
            console.error('Token decode error:', error);
            this.logout();
            return null;
        }
    }

    updateAuthUI() {
        const authLink = document.getElementById('auth-link');
        authLink.textContent = 'Logout';
        authLink.href = '#';
        authLink.addEventListener('click', (e) => {
            e.preventDefault();
            this.logout();
        });
    }

    // ✅ Dynamically set Home link
    updateHomeLink() {
        const homeLink = document.getElementById('home-link'); 
        if (!homeLink) return;

        if (this.userRole === 'teacher') {
            homeLink.href = '/teacher-dashboard';
        } else {
            homeLink.href = '/student-dashboard';
        }
    }

    showDashboard() {
        // Hide loading state
        document.getElementById('loadingState').style.display = 'none';

        // Show appropriate dashboard based on role
        if (this.userRole === 'teacher') {
            document.getElementById('teacherDashboard').style.display = 'block';
            document.getElementById('studentDashboard').style.display = 'none';
        } else {
            document.getElementById('studentDashboard').style.display = 'block';
            document.getElementById('teacherDashboard').style.display = 'none';
        }

        // Update welcome message
        const welcomeMessage = document.getElementById('welcomeMessage');
        if (this.userRole === 'teacher') {
            const name = this.currentUser.firstName || this.currentUser.username;
            welcomeMessage.textContent = `Welcome back, ${name}! Manage your quizzes and track student progress.`;
        } else {
            welcomeMessage.textContent = `Welcome back, ${this.currentUser.username}! Take quizzes and track your progress.`;
        }
    }

    async loadDashboardData() {
        if (this.userRole === 'teacher') {
            await this.loadTeacherData();
        } else {
            await this.loadStudentData();
        }
    }

    async loadTeacherData() {
        try {
            const token = localStorage.getItem('teacherToken');
            const response = await fetch('/api/quiz/teacher', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const quizzes = await response.json();
                this.updateTeacherStats(quizzes);
                this.updateRecentQuizzes(quizzes);
            } else {
                console.error('Failed to load teacher data');
            }
        } catch (error) {
            console.error('Error loading teacher data:', error);
        }
    }

    async loadStudentData() {
        try {
            const token = localStorage.getItem('studentToken');
            // For now, placeholder data
            this.updateStudentStats({
                quizzesTaken: 0,
                averageTime: '0 min',
                successRate: '0%'
            });
            this.updateRecentActivity([]);
        } catch (error) {
            console.error('Error loading student data:', error);
        }
    }

    updateTeacherStats(quizzes) {
        const totalQuizzes = quizzes.length;
        const activeQuizzes = quizzes.filter(quiz => quiz.isActive).length;
        const totalQuestions = quizzes.reduce((sum, quiz) => sum + (quiz.questions ? quiz.questions.length : 0), 0);

        document.getElementById('totalQuizzes').textContent = totalQuizzes;
        document.getElementById('activeQuizzes').textContent = activeQuizzes;
        document.getElementById('totalQuestions').textContent = totalQuestions;
    }

    updateStudentStats(stats) {
        document.getElementById('quizzesTaken').textContent = stats.quizzesTaken;
        document.getElementById('averageTime').textContent = stats.averageTime;
        document.getElementById('successRate').textContent = stats.successRate;
    }

    updateRecentQuizzes(quizzes) {
        const recentQuizzesList = document.getElementById('recentQuizzesList');
        const recentQuizzes = quizzes.slice(0, 5);

        if (recentQuizzes.length === 0) {
            recentQuizzesList.innerHTML = '<p style="text-align: center; color: #718096;">No quizzes created yet.</p>';
            return;
        }

        recentQuizzesList.innerHTML = recentQuizzes.map(quiz => `
            <div class="quiz-item">
                <div class="quiz-title">${quiz.title}</div>
                <div class="quiz-meta">
                    Created: ${new Date(quiz.createdAt).toLocaleDateString()} | 
                    Questions: ${quiz.questions ? quiz.questions.length : 0} | 
                    Status: ${quiz.isActive ? 'Active' : 'Inactive'}
                </div>
            </div>
        `).join('');
    }

    updateRecentActivity(activities) {
        const recentActivityList = document.getElementById('recentActivityList');
        
        if (activities.length === 0) {
            recentActivityList.innerHTML = '<p style="text-align: center; color: #718096;">No recent activity.</p>';
            return;
        }

        recentActivityList.innerHTML = activities.map(activity => `
            <div class="activity-item">
                <div class="activity-title">${activity.title}</div>
                <div class="activity-meta">
                    ${activity.description} | ${new Date(activity.timestamp).toLocaleDateString()}
                </div>
            </div>
        `).join('');
    }

    logout() {
        localStorage.removeItem('teacherToken');
        localStorage.removeItem('studentToken');
        localStorage.removeItem('currentQuiz');
        window.location.href = '/home';
    }
}

// Initialize dashboard page when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    new DashboardPage();
});
