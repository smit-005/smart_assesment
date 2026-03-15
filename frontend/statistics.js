class StatisticsPage {
    constructor() {
        this.currentUser = null;
        this.quizzes = [];
        this.filters = {
            dateRange: 'all',
            sortBy: 'created',
            searchTerm: ''
        };
        this.init();
    }

    init() {
        this.checkAuth();
        this.bindEvents();
        this.setupMobileMenu();
        this.loadStatistics();
    }

    bindEvents() {
        // Refresh button
        const refreshBtn = document.getElementById('refreshBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadStatistics();
            });
        }

        // Modal close button
        const closeBtn = document.querySelector('.close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.closeModal();
            });
        }

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal();
            }
        });

        // Filter events
        const dateFilter = document.getElementById('dateFilter');
        const sortBy = document.getElementById('sortBy');
        const searchQuiz = document.getElementById('searchQuiz');

        if (dateFilter) {
            dateFilter.addEventListener('change', (e) => {
                this.filters.dateRange = e.target.value;
                this.applyFilters();
            });
        }

        if (sortBy) {
            sortBy.addEventListener('change', (e) => {
                this.filters.sortBy = e.target.value;
                this.applyFilters();
            });
        }

        if (searchQuiz) {
            searchQuiz.addEventListener('input', (e) => {
                this.filters.searchTerm = e.target.value.toLowerCase();
                this.applyFilters();
            });
        }
    }

    setupMobileMenu() {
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

    checkAuth() {
        const teacherToken = localStorage.getItem('teacherToken');
        
        if (!teacherToken) {
            // Redirect to login if not authenticated as teacher
            window.location.href = '/login';
            return;
        }

        this.currentUser = this.decodeToken(teacherToken);
        this.updateAuthUI();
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
        authLink.addEventListener('click', (e) => {
            e.preventDefault();
            this.logout();
        });
    }

    async loadStatistics() {
        try {
            const token = localStorage.getItem('teacherToken');
            const response = await fetch('/api/teachers/statistics', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.displayStatistics(data);
                await this.loadQuizHistory();
            } else {
                const errorData = await response.json();
                console.error('Failed to load statistics:', errorData);
                this.showLoadingError();
            }
        } catch (error) {
            console.error('Error loading statistics:', error);
            this.showLoadingError();
        }
    }

    async loadQuizHistory() {
        try {
            const token = localStorage.getItem('teacherToken');
            const response = await fetch('/api/quiz/teacher', {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.quizzes = data.quizzes || [];
                this.displayQuizHistoryTable(this.quizzes);
            } else {
                console.error('Failed to load quiz history');
            }
        } catch (error) {
            console.error('Error loading quiz history:', error);
        }
    }

    displayStatistics(data) {
        // Display overview statistics
        document.getElementById('totalStudents').textContent = data.overview.totalStudents;
        document.getElementById('totalQuizzes').textContent = data.overview.totalQuizzes;
        document.getElementById('totalAttempts').textContent = data.overview.totalAttempts;
        document.getElementById('averageScore').textContent = `${data.overview.averageScore}%`;
        document.getElementById('highestScore').textContent = `${data.overview.highestScore || 0}%`;
        document.getElementById('recentAttempts').textContent = data.overview.recentAttempts;

        // Display analytics
        this.displayAnalytics(data);

        // Display top students
        this.displayTopStudents(data.topStudents);

        // Display quiz history
        this.displayQuizHistory(data.quizStats);
    }

    displayAnalytics(data) {
        // Display grade distribution
        this.displayGradeDistribution(data.quizStats);
        
        // Display performance trends
        this.displayPerformanceTrends(data);
        
        // Display question difficulty
        this.displayQuestionDifficulty(data.quizStats);
    }

    displayGradeDistribution(quizStats) {
        const container = document.getElementById('gradeDistribution');
        if (!container) return;

        // Calculate overall grade distribution from all quiz attempts
        const gradeDistribution = {
            'A (90-100%)': 0,
            'B (80-89%)': 0,
            'C (70-79%)': 0,
            'D (60-69%)': 0,
            'F (Below 60%)': 0
        };

        // This is a simplified calculation - in a real app, you'd get this from the backend
        const totalAttempts = quizStats.reduce((sum, quiz) => sum + quiz.attempts, 0);
        
        // Simulate grade distribution based on average scores
        quizStats.forEach(quiz => {
            const avgScore = quiz.averageScore;
            const attempts = quiz.attempts;
            
            if (avgScore >= 90) gradeDistribution['A (90-100%)'] += attempts * 0.3;
            else if (avgScore >= 80) gradeDistribution['B (80-89%)'] += attempts * 0.4;
            else if (avgScore >= 70) gradeDistribution['C (70-79%)'] += attempts * 0.2;
            else if (avgScore >= 60) gradeDistribution['D (60-69%)'] += attempts * 0.1;
            else gradeDistribution['F (Below 60%)'] += attempts * 0.1;
        });

        const html = Object.entries(gradeDistribution).map(([grade, count]) => {
            const percentage = totalAttempts > 0 ? Math.round((count / totalAttempts) * 100) : 0;
            const gradeClass = grade.split(' ')[0].toLowerCase();
            
            return `
                <div class="grade-item grade-${gradeClass}">
                    <span class="grade-label">${grade}</span>
                    <div>
                        <span class="grade-count">${Math.round(count)} students</span>
                        <span class="grade-percentage">${percentage}%</span>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = html || '<p style="text-align: center; color: #666;">No data available</p>';
    }

    displayPerformanceTrends(data) {
        const container = document.getElementById('performanceTrends');
        if (!container) return;

        const trends = [
            { label: 'Average Score', value: `${data.overview.averageScore}%` },
            { label: 'Highest Score', value: `${data.overview.highestScore}%` },
            { label: 'Total Attempts', value: data.overview.totalAttempts },
            { label: 'Active Quizzes', value: data.quizStats.filter(q => q.isActive).length },
            { label: 'Total Questions', value: data.quizStats.reduce((sum, q) => sum + q.totalQuestions, 0) }
        ];

        const html = trends.map(trend => `
            <div class="trend-item">
                <span class="trend-label">${trend.label}</span>
                <span class="trend-value">${trend.value}</span>
            </div>
        `).join('');

        container.innerHTML = html;
    }

    displayQuestionDifficulty(quizStats) {
        const container = document.getElementById('questionDifficulty');
        if (!container) return;

        // Calculate difficulty based on average scores
        const difficulties = [
            { label: 'Easy Questions', percentage: 0, class: 'easy' },
            { label: 'Medium Questions', percentage: 0, class: 'medium' },
            { label: 'Hard Questions', percentage: 0, class: 'hard' }
        ];

        // Analyze quiz performance to determine difficulty
        quizStats.forEach(quiz => {
            const avgScore = quiz.averageScore;
            if (avgScore >= 80) difficulties[0].percentage += 1;
            else if (avgScore >= 60) difficulties[1].percentage += 1;
            else difficulties[2].percentage += 1;
        });

        const total = difficulties.reduce((sum, d) => sum + d.percentage, 0);
        if (total > 0) {
            difficulties.forEach(d => d.percentage = Math.round((d.percentage / total) * 100));
        }

        const html = difficulties.map(diff => `
            <div class="difficulty-item">
                <span class="difficulty-label">${diff.label}</span>
                <div class="difficulty-bar">
                    <div class="difficulty-fill ${diff.class}" style="width: ${diff.percentage}%"></div>
                </div>
                <span class="difficulty-percentage">${diff.percentage}%</span>
            </div>
        `).join('');

        container.innerHTML = html || '<p style="text-align: center; color: #666;">No data available</p>';
    }

    displayTopStudents(students) {
        const container = document.getElementById('topStudentsList');
        
        if (students.length === 0) {
            container.innerHTML = '<p class="loading">No students have taken quizzes yet.</p>';
            return;
        }

        container.innerHTML = students.map((student, index) => `
            <div class="student-item" onclick="statisticsPage.showStudentProgress('${student.student._id}')">
                <div class="student-info">
                    <div class="student-avatar">
                        ${(student.student.fullName || student.student.username).charAt(0).toUpperCase()}
                    </div>
                    <div class="student-details">
                        <h4>${student.student.fullName || student.student.username}</h4>
                        <p>${student.student.email}</p>
                    </div>
                </div>
                <div class="student-score">
                    ${Math.round(student.averageScore * 100) / 100}%
                </div>
            </div>
        `).join('');
    }

    displayQuizHistory(quizStats) {
        const tableBody = document.getElementById('historyTableBody');
        if (!tableBody) return;

        tableBody.innerHTML = '';

        if (quizStats.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #666;">No quiz history found</td></tr>';
            return;
        }

        quizStats.forEach(quiz => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${quiz.quizTitle}</td>
                <td>${quiz.totalQuestions}</td>
                <td>${quiz.duration || 'N/A'} min</td>
                <td>${quiz.attempts}</td>
                <td>${quiz.averageScore.toFixed(1)}%</td>
                <td>${new Date(quiz.createdAt || Date.now()).toLocaleDateString()}</td>
                <td>
                    <span class="status-badge ${quiz.isActive ? 'active' : 'inactive'}">
                        ${quiz.isActive ? 'Active' : 'Inactive'}
                    </span>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }

    async downloadAnalyticsReport(quizId, quizTitle) {
        try {
            const token = localStorage.getItem('teacherToken');
            if (!token) {
                alert('Please log in again to download reports.');
                return;
            }

            const response = await fetch(`/api/quiz/${quizId}/analytics-report`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const blob = await response.blob();
                
                // Check if blob is actually a PDF
                if (blob.type !== 'application/pdf') {
                    const text = await blob.text();
                    if (text.includes('<!DOCTYPE')) {
                        alert('Server returned HTML instead of PDF. Please check if the quiz has results.');
                        return;
                    }
                }
                
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${quizTitle.replace(/[^a-zA-Z0-9]/g, '_')}_Analytics_Report.pdf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
            } else {
                let errorMessage = 'Failed to download report';
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.message || errorMessage;
                } catch (e) {
                    errorMessage = `Server error: ${response.status}`;
                }
                alert(errorMessage);
            }
        } catch (error) {
            console.error('Download report error:', error);
            alert('Failed to download report. Please check your connection and try again.');
        }
    }

    displayQuizHistoryTable(quizzes) {
        const tbody = document.getElementById('quizHistoryTableBody');
        
        if (quizzes.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center" style="padding: 2rem; color: var(--gray-500);">
                        No quizzes created yet.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = quizzes.map(quiz => {
            const participants = quiz.participants || 0;
            const avgScore = quiz.averageScore || 0;
            const completionRate = quiz.completionRate || 0;
            
            // Determine score class
            let scoreClass = 'score-poor';
            if (avgScore >= 90) scoreClass = 'score-excellent';
            else if (avgScore >= 80) scoreClass = 'score-good';
            else if (avgScore >= 70) scoreClass = 'score-average';
            
            // Determine completion rate class
            let rateClass = 'rate-low';
            if (completionRate >= 80) rateClass = 'rate-high';
            else if (completionRate >= 60) rateClass = 'rate-medium';
            
            return `
                <tr>
                    <td>
                        <div class="quiz-name">${quiz.title}</div>
                        <div class="quiz-code" style="font-size: 0.75rem; color: var(--gray-500);">
                            Code: ${quiz.code}
                        </div>
                    </td>
                    <td class="quiz-date">${new Date(quiz.createdAt).toLocaleDateString()}</td>
                    <td class="participants-count">${participants}</td>
                    <td class="average-score ${scoreClass}">${avgScore}%</td>
                    <td class="completion-rate ${rateClass}">${completionRate}%</td>
                    <td>
                        <div class="quiz-actions">
                            <button class="btn-view-report" onclick="statisticsPage.viewQuizReport('${quiz._id}', '${quiz.title}')">
                                📊 View Report
                            </button>
                            <button class="btn-download-pdf" onclick="statisticsPage.downloadQuizPDF('${quiz._id}', '${quiz.title}')">
                                📄 PDF
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async showStudentProgress(studentId) {
        try {
            const token = localStorage.getItem('teacherToken');
            const response = await fetch(`/api/teachers/statistics/student/${studentId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.displayStudentProgressModal(data);
            } else {
                console.error('Failed to load student progress');
            }
        } catch (error) {
            console.error('Error loading student progress:', error);
        }
    }

    displayStudentProgressModal(data) {
        // Update modal content
        document.getElementById('studentName').textContent = `${data.student.fullName || data.student.username}'s Progress`;
        document.getElementById('studentAttempts').textContent = data.statistics.totalAttempts;
        document.getElementById('studentAvgScore').textContent = `${data.statistics.averageScore}%`;
        document.getElementById('studentQuizzesTaken').textContent = data.statistics.quizzesTaken;

        // Display progress data
        const progressContainer = document.getElementById('progressData');
        if (data.progressData.length === 0) {
            progressContainer.innerHTML = '<p>No quiz attempts yet.</p>';
        } else {
            progressContainer.innerHTML = data.progressData.map(progress => `
                <div class="progress-item">
                    <div>
                        <h4>${progress.quizTitle}</h4>
                        <p>Attempt ${progress.attempt} • ${new Date(progress.date).toLocaleDateString()}</p>
                    </div>
                    <div class="progress-score">
                        ${progress.score}%
                    </div>
                </div>
            `).join('');
        }

        // Show modal
        document.getElementById('studentProgressModal').style.display = 'block';
    }

    closeModal() {
        document.getElementById('studentProgressModal').style.display = 'none';
    }

    showLoadingError() {
        // Show error message in each section
        document.getElementById('topStudentsList').innerHTML = '<p class="loading">Failed to load data. Please try again.</p>';
        document.getElementById('quizStatsGrid').innerHTML = '<p class="loading">Failed to load data. Please try again.</p>';
        document.getElementById('recentActivityList').innerHTML = '<p class="loading">Failed to load data. Please try again.</p>';
    }

    async downloadQuizPDF(quizId, quizTitle) {
        try {
            const token = localStorage.getItem('teacherToken');
            const response = await fetch(`/api/quiz/${quizId}/answers-pdf`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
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

    async viewQuizResults(quizId) {
        try {
            const token = localStorage.getItem('teacherToken');
            const response = await fetch(`/api/quiz/${quizId}/results`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.displayQuizResultsModal(data);
            } else {
                const result = await response.json();
                alert('Error: ' + result.message);
            }
        } catch (error) {
            console.error('View results error:', error);
            alert('Failed to load quiz results. Please try again.');
        }
    }

    displayQuizResultsModal(data) {
        // Create a modal for quiz results
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';
        modal.innerHTML = `
            <div class="modal-content large-modal">
                <span class="close" onclick="this.closest('.modal').remove()">&times;</span>
                <h2>Quiz Results: ${data.quiz.title}</h2>
                <div class="quiz-results-summary">
                    <div class="result-stat">
                        <h3>${data.statistics.totalAttempts}</h3>
                        <p>Total Attempts</p>
                    </div>
                    <div class="result-stat">
                        <h3>${data.statistics.averageScore}%</h3>
                        <p>Average Score</p>
                    </div>
                    <div class="result-stat">
                        <h3>${data.statistics.highestScore}%</h3>
                        <p>Highest Score</p>
                    </div>
                    <div class="result-stat">
                        <h3>${data.statistics.lowestScore}%</h3>
                        <p>Lowest Score</p>
                    </div>
                </div>
                <div class="results-list">
                    <h3>Student Results</h3>
                    <div class="results-table">
                        ${data.results.map(result => `
                            <div class="result-row">
                                <div class="student-info">
                                    <span class="student-name">${result.student.username}</span>
                                    <span class="student-email">${result.student.email}</span>
                                </div>
                                <div class="result-score">${result.percentage}%</div>
                                <div class="result-marks">${result.earnedMarks}/${result.totalMarks}</div>
                                <div class="result-time">${new Date(result.completedAt).toLocaleDateString()}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Close modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    async viewQuizReport(quizId, quizTitle) {
        try {
            const token = localStorage.getItem('teacherToken');
            const response = await fetch(`/api/quiz/results/${quizId}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.displayQuizReportModal(data, quizTitle);
            } else {
                const result = await response.json();
                alert('Error: ' + result.message);
            }
        } catch (error) {
            console.error('View quiz report error:', error);
            alert('Failed to load quiz report. Please try again.');
        }
    }

    displayQuizReportModal(data, quizTitle) {
        // Create modal
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.style.display = 'block';

        modal.innerHTML = `
            <div class="modal-content" style="max-width: 90vw; max-height: 90vh; overflow-y: auto;">
                <div class="modal-header">
                    <h2>Quiz Report: ${quizTitle}</h2>
                    <span class="close">&times;</span>
                </div>
                <div class="modal-body">
                    <div class="report-summary">
                        <h3>Summary</h3>
                        <div class="summary-stats">
                            <div class="stat-item">
                                <span class="stat-label">Total Participants:</span>
                                <span class="stat-value">${data.statistics.totalAttempts}</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-label">Average Score:</span>
                                <span class="stat-value">${data.statistics.averageScore}%</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-label">Highest Score:</span>
                                <span class="stat-value">${data.statistics.highestScore}%</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-label">Lowest Score:</span>
                                <span class="stat-value">${data.statistics.lowestScore}%</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="report-charts">
                        <div class="chart-container">
                            <h3>Score Distribution</h3>
                            <canvas id="reportScoreChart" width="400" height="200"></canvas>
                        </div>
                    </div>
                    
                    <div class="report-participants">
                        <h3>Participant Details</h3>
                        <div class="participants-table-container">
                            <table class="participants-table">
                                <thead>
                                    <tr>
                                        <th>Student Name</th>
                                        <th>Email</th>
                                        <th>Score</th>
                                        <th>Marks</th>
                                        <th>Time Taken</th>
                                        <th>Submitted At</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${data.results.map(result => `
                                        <tr>
                                            <td>${result.student?.username || 'Unknown'}</td>
                                            <td>${result.student?.email || 'N/A'}</td>
                                            <td class="score-${this.getScoreClass(result.percentage)}">${result.percentage}%</td>
                                            <td>${result.earnedMarks}/${result.totalMarks}</td>
                                            <td>${Math.round(result.timeTaken / 60)} min</td>
                                            <td>${new Date(result.completedAt || result.createdAt).toLocaleString()}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-primary" onclick="statisticsPage.downloadReportPDF('${data.quiz.title}')">
                        📄 Download Report PDF
                    </button>
                    <button class="btn btn-secondary" onclick="statisticsPage.closeModal()">
                        Close
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Initialize chart
        this.createReportScoreChart(data.results);

        // Close modal events
        modal.querySelector('.close').addEventListener('click', () => {
            this.closeModal();
        });

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });
    }

    createReportScoreChart(results) {
        const ctx = document.getElementById('reportScoreChart');
        if (!ctx) return;

        // Calculate score distribution
        const distribution = {
            excellent: results.filter(r => r.percentage >= 90).length,
            good: results.filter(r => r.percentage >= 80 && r.percentage < 90).length,
            average: results.filter(r => r.percentage >= 70 && r.percentage < 80).length,
            belowAverage: results.filter(r => r.percentage >= 60 && r.percentage < 70).length,
            poor: results.filter(r => r.percentage < 60).length
        };

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Excellent (90-100%)', 'Good (80-89%)', 'Average (70-79%)', 'Below Average (60-69%)', 'Poor (<60%)'],
                datasets: [{
                    data: [distribution.excellent, distribution.good, distribution.average, distribution.belowAverage, distribution.poor],
                    backgroundColor: ['#10b981', '#06d6a0', '#f59e0b', '#f97316', '#ef4444'],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    getScoreClass(score) {
        if (score >= 90) return 'excellent';
        if (score >= 80) return 'good';
        if (score >= 70) return 'average';
        if (score >= 60) return 'below-average';
        return 'poor';
    }

    applyFilters() {
        let filteredQuizzes = [...this.quizzes];

        // Apply date filter
        if (this.filters.dateRange !== 'all') {
            const days = parseInt(this.filters.dateRange);
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - days);
            
            filteredQuizzes = filteredQuizzes.filter(quiz => 
                new Date(quiz.createdAt) >= cutoffDate
            );
        }

        // Apply search filter
        if (this.filters.searchTerm) {
            filteredQuizzes = filteredQuizzes.filter(quiz =>
                quiz.title.toLowerCase().includes(this.filters.searchTerm)
            );
        }

        // Apply sorting
        filteredQuizzes.sort((a, b) => {
            switch (this.filters.sortBy) {
                case 'title':
                    return a.title.localeCompare(b.title);
                case 'participants':
                    return (b.participants || 0) - (a.participants || 0);
                case 'avgScore':
                    return (b.averageScore || 0) - (a.averageScore || 0);
                case 'created':
                default:
                    return new Date(b.createdAt) - new Date(a.createdAt);
            }
        });

        this.displayQuizHistoryTable(filteredQuizzes);
    }

    async downloadReportPDF(quizTitle) {
        // This would generate a comprehensive PDF report
        alert('PDF report generation feature will be implemented in the next phase.');
    }

    logout() {
        localStorage.removeItem('teacherToken');
        localStorage.removeItem('studentToken');
        localStorage.removeItem('currentQuiz');
        window.location.href = '/home';
    }
}

// Initialize statistics page when DOM loads
let statisticsPage;
document.addEventListener('DOMContentLoaded', () => {
    statisticsPage = new StatisticsPage();
});
