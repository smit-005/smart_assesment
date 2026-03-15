class ContactPage {
    constructor() {
        this.init();
    }

    init() {
        this.bindEvents();
        this.setupMobileMenu();
        this.checkAuth();
    }

    bindEvents() {
        // Contact form submission
        document.getElementById('contactForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleContactSubmit();
        });

        // FAQ toggle functionality
        document.querySelectorAll('.faq-question').forEach(question => {
            question.addEventListener('click', () => {
                this.toggleFAQ(question);
            });
        });

        // Modal close buttons
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', () => {
                this.closeAllModals();
            });
        });

        // Close modals when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeAllModals();
            }
        });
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
        const studentToken = localStorage.getItem('studentToken');

        if (teacherToken) {
            this.userRole = 'teacher';
        } else if (studentToken) {
            this.userRole = 'student';
        } else {
            this.userRole = 'guest'; // <-- important for guests
        }

        this.updateAuthUI();
    }

    updateAuthUI() {
        const authLink = document.getElementById('auth-link');
        const homeLink = document.getElementById('home-link');
        const roleLink = document.getElementById('role-link');
        const navMenu = document.querySelector('.nav-menu');

        if (!authLink || !homeLink || !navMenu) return;

        // Remove existing Study Materials link if present
        const existingStudyLink = document.getElementById('study-materials-link');
        if (existingStudyLink) existingStudyLink.remove();

        // Auth link logic
        if (this.userRole === 'teacher' || this.userRole === 'student') {
            authLink.textContent = 'Logout';
            authLink.href = '#';
            authLink.onclick = (e) => {
                e.preventDefault();
                this.logout();
            };
        } else {
            authLink.textContent = 'Login';
            authLink.href = '/login';
            authLink.onclick = null;

            // Insert Study Materials link for guests
            const li = document.createElement('li');
            li.classList.add('nav-item');
            li.id = 'study-materials-link';
            li.innerHTML = `<a href="/study-materials" class="nav-link">Study Materials</a>`;
            navMenu.insertBefore(li, roleLink); // Insert before role-link
        }

        // Home / role link logic
        if (this.userRole === 'teacher') {
            homeLink.textContent = 'Teacher Dashboard';
            homeLink.href = '/teacher-dashboard';
            roleLink.innerHTML = `<a href="/statistics" class="nav-link">Statistics</a>`;
        } else if (this.userRole === 'student') {
            homeLink.textContent = 'Student Dashboard';
            homeLink.href = '/student-dashboard';
            roleLink.innerHTML = `<a href="/study-materials" class="nav-link">Study Materials</a>`;
        } else {
            // Guest: Home stays 'Home', roleLink empty
            homeLink.textContent = 'Home';
            homeLink.href = '/home';
            roleLink.innerHTML = '';
        }
    }

    async handleContactSubmit() {
        const formData = new FormData(document.getElementById('contactForm'));
        const contactData = {
            name: formData.get('name'),
            email: formData.get('email'),
            role: formData.get('role'),
            subject: formData.get('subject'),
            message: formData.get('message')
        };

        // Validate form data
        if (!contactData.name || !contactData.email || !contactData.role || !contactData.subject || !contactData.message) {
            this.showError('Validation Error', 'Please fill in all required fields.');
            return;
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(contactData.email)) {
            this.showError('Invalid Email', 'Please enter a valid email address.');
            return;
        }

        try {
            // First, save to database
            const response = await fetch('/api/contact/submit', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(contactData)
            });

            const result = await response.json();

            if (response.ok) {
                // Then send email using EmailJS
                await this.sendEmailNotification(contactData);
                this.showSuccess(result.message);
                document.getElementById('contactForm').reset();
            } else {
                this.showError('Submission Failed', result.message);
            }
        } catch (error) {
            console.error('Contact submission error:', error);
            this.showError('Connection Error', 'Failed to send message. Please try again.');
        }
    }

    async sendEmailNotification(contactData) {
        try {
            // EmailJS configuration
            const serviceId = 'service_3k71btt';
            const templateId = 'template_l9aphvb';
            const publicKey = 'wfIUS6VtIpoQdbfb9';

            // Template parameters
            const templateParams = {
                name: contactData.name,
                full_name: contactData.name,
                email: contactData.email,
                subject: contactData.subject,
                message: contactData.message,
                time: new Date().toLocaleString(),
                role: contactData.role
            };

            // Send email using EmailJS
            const result = await emailjs.send(serviceId, templateId, templateParams, publicKey);
            console.log('Email sent successfully:', result);

        } catch (error) {
            console.error('Email sending failed:', error);
            // Don't show error to user as the form was already saved to database
        }
    }

    toggleFAQ(questionElement) {
        const faqItem = questionElement.parentElement;
        const isActive = faqItem.classList.contains('active');

        // Close all other FAQ items
        document.querySelectorAll('.faq-item').forEach(item => {
            item.classList.remove('active');
        });

        // Toggle current FAQ item
        if (!isActive) {
            faqItem.classList.add('active');
        }
    }

    showSuccess(message) {
        document.getElementById('successModal').style.display = 'block';
    }

    showError(title, message) {
        document.getElementById('errorTitle').textContent = title;
        document.getElementById('errorMessage').textContent = message;
        document.getElementById('errorModal').style.display = 'block';
    }

    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
    }

    logout() {
        localStorage.removeItem('teacherToken');
        localStorage.removeItem('studentToken');
        localStorage.removeItem('currentQuiz');
        window.location.href = '/home';
    }
}

// Global functions for modal closing
function closeSuccessModal() {
    contactPage.closeAllModals();
}

function closeErrorModal() {
    contactPage.closeAllModals();
}

// Initialize contact page when DOM loads
let contactPage;
document.addEventListener('DOMContentLoaded', () => {
    contactPage = new ContactPage();
});
