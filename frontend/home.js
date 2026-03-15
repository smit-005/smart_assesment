
class HomePage {
    constructor() {
        this.init();
    }

    init() {
        this.updateNavigation();
        this.bindEvents();
        this.initUIEnhancements();
        this.setupDashboardButtons();
    }

    updateNavigation() {
        const teacherToken = localStorage.getItem('teacherToken');
        const studentToken = localStorage.getItem('studentToken');
        const authLink = document.getElementById('auth-link');
        const startTeachingBtn = document.querySelector('.hero-buttons .btn-primary');
        const demoQuizBtn = document.querySelector('.hero-buttons .btn-secondary');
        const teacherDashboardBtn = document.querySelector('a[href="/teacher-dashboard"]');
        const studentDashboardBtn = document.querySelector('a[href="/student-dashboard"]');

        if (teacherToken || studentToken) {
            // User is logged in
            if (authLink) {
                authLink.textContent = 'Logout';
                authLink.href = '#';
                authLink.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.logout();
                });
            }

            if (teacherToken) {
                // Teacher is logged in
                if (startTeachingBtn) {
                    startTeachingBtn.innerHTML = '<span>👩‍🏫</span>Teacher Dashboard';
                    startTeachingBtn.href = '/teacher-dashboard';
                }
                if (demoQuizBtn) {
                    demoQuizBtn.innerHTML = '<span>📊</span>View Analytics';
                    demoQuizBtn.href = '/teacher-dashboard';
                }
            } else {
                // Student is logged in
                if (startTeachingBtn) {
                    startTeachingBtn.innerHTML = '<span>🎓</span>Student Dashboard';
                    startTeachingBtn.href = '/student-dashboard';
                }
                if (demoQuizBtn) {
                    demoQuizBtn.innerHTML = '<span>📝</span>Take Quiz';
                    demoQuizBtn.href = '/student-dashboard';
                }
            }
        } else {
            // User is not logged in - redirect to login when clicking dashboard buttons
            if (teacherDashboardBtn) {
                teacherDashboardBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    window.location.href = '/login';
                });
            }
            if (studentDashboardBtn) {
                studentDashboardBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    window.location.href = '/login';
                });
            }
            
            // Keep original text for non-logged in users
            if (authLink) {
                authLink.textContent = 'Login';
                authLink.href = '/login';
            }
        }
    }

    bindEvents() {
        // Mobile menu toggle
        const hamburger = document.getElementById('hamburger');
        const navMenu = document.getElementById('nav-menu');
        
        if (hamburger) {
            hamburger.addEventListener('click', () => {
                hamburger.classList.toggle('active');
                navMenu.classList.toggle('active');
            });
        }

        // Close mobile menu when clicking on a link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                const hamburger = document.getElementById('hamburger');
                const navMenu = document.getElementById('nav-menu');
                if (hamburger && navMenu) {
                    hamburger.classList.remove('active');
                    navMenu.classList.remove('active');
                }
            });
        });
    }

    initUIEnhancements() {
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
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            });
        }

        // Scroll reveal animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver(function(entries) {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    observer.unobserve(entry.target);
                }
            });
        }, observerOptions);

        // Observe all scroll reveal elements
        document.querySelectorAll('.scroll-reveal').forEach(el => {
            observer.observe(el);
        });

        // Create floating particles in hero section
        this.createParticles();

        // Smooth scrolling for anchor links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });

        // Add loading states to buttons
        document.querySelectorAll('.btn').forEach(btn => {
            btn.addEventListener('click', function() {
                // Don't add loading state to demo button or external links
                if (!this.href || this.href.includes('#') || this.href.includes('demo')) return;

                this.style.opacity = '0.8';
                this.style.transform = 'scale(0.98)';

                setTimeout(() => {
                    this.style.opacity = '';
                    this.style.transform = '';
                }, 200);
            });
        });

        // Preload critical images
        const criticalImages = ['./assets/logo.png'];
        criticalImages.forEach(src => {
            const img = new Image();
            img.src = src;
        });

        // Add focus management for accessibility
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Tab') {
                document.body.classList.add('keyboard-navigation');
            }
        });

        document.addEventListener('mousedown', function() {
            document.body.classList.remove('keyboard-navigation');
        });
    }

    createParticles() {
        const particlesContainer = document.getElementById('hero-particles');
        if (!particlesContainer) return;
        
        const particleCount = 50;

        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.animationDelay = Math.random() * 15 + 's';
            particle.style.animationDuration = (Math.random() * 10 + 10) + 's';
            particlesContainer.appendChild(particle);
        }
    }

    setupDashboardButtons() {
        const teacherToken = localStorage.getItem('teacherToken');
        const studentToken = localStorage.getItem('studentToken');
        
        // Setup teacher dashboard button
        const teacherDashboardBtn = document.querySelector('a[href="/teacher-dashboard"]');
        if (teacherDashboardBtn) {
            teacherDashboardBtn.addEventListener('click', (e) => {
                if (!teacherToken) {
                    e.preventDefault();
                    alert('Please login as a teacher to access the teacher dashboard.');
                    window.location.href = '/login';
                }
            });
        }
        
        // Setup student dashboard button
        const studentDashboardBtn = document.querySelector('a[href="/student-dashboard"]');
        if (studentDashboardBtn) {
            studentDashboardBtn.addEventListener('click', (e) => {
                if (!studentToken) {
                    e.preventDefault();
                    alert('Please login as a student to access the student dashboard.');
                    window.location.href = '/login';
                }
            });
        }
        
        // Setup profile link authentication
        const profileLink = document.querySelector('a[href="/profile"]');
        if (profileLink) {
            profileLink.addEventListener('click', (e) => {
                if (!teacherToken && !studentToken) {
                    e.preventDefault();
                    alert('Please login to access your profile.');
                    window.location.href = '/login';
                }
            });
        }
    }

    logout() {
        localStorage.removeItem('teacherToken');
        localStorage.removeItem('studentToken');
        localStorage.removeItem('currentQuiz');
        window.location.href = '/home';
    }
}

// Performance optimization: Throttle scroll events
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    }
}

// Apply throttling to scroll events
window.addEventListener('scroll', throttle(function() {
    // Scroll-dependent functionality here
}, 16)); // ~60fps

// Initialize home page when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    new HomePage();
});
