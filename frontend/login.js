class LoginInterface {
    constructor() {
        this.currentRole = 'teacher';
        this.init();
    }

    init() {
        this.bindEvents();
        this.updateTeacherFields();
    }

    bindEvents() {
        document.querySelectorAll('.role-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.selectRole(e.target.dataset.role);
            });
        });

        document.getElementById('showRegister').addEventListener('click', (e) => {
            e.preventDefault();
            this.showRegisterForm();
        });

        document.getElementById('showLogin').addEventListener('click', (e) => {
            e.preventDefault();
            this.showLoginForm();
        });

        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });

        document.querySelector('.close').addEventListener('click', () => {
            this.closeErrorModal();
        });

        // Show/Hide password toggle
        document.querySelectorAll('.toggle-password').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Use currentTarget to ensure we get the button element
                const button = e.currentTarget;
                const targetId = button.dataset.target;
                const input = document.getElementById(targetId);
                const iconShow = button.querySelector('.icon-show');
                const iconHide = button.querySelector('.icon-hide');

                if (input.type === "password") {
                    input.type = "text";
                    iconShow.style.display = 'none';
                    iconHide.style.display = 'block';
                } else {
                    input.type = "password";
                    iconShow.style.display = 'block';
                    iconHide.style.display = 'none';
                }
            });
        });


        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeErrorModal();
            }
        });
    }

    selectRole(role) {
        this.currentRole = role;
        document.querySelectorAll('.role-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.role === role) btn.classList.add('active');
        });
        this.updateTeacherFields();
    }

    updateTeacherFields() {
        const teacherFields = document.getElementById('teacherFields');
        const studentFields = document.getElementById('studentFields');

        if (this.currentRole === 'teacher') {
            teacherFields.style.display = 'block';
            studentFields.style.display = 'none';
            teacherFields.querySelectorAll('input').forEach(input => input.required = true);
            studentFields.querySelectorAll('input, select').forEach(input => input.required = false);
        } else {
            teacherFields.style.display = 'none';
            studentFields.style.display = 'block';
            teacherFields.querySelectorAll('input').forEach(input => input.required = false);
            studentFields.querySelectorAll('input, select').forEach(input => input.required = true);
        }
    }

    showRegisterForm() {
        document.querySelector('.login-container').style.display = 'none';
        document.querySelector('.register-container').style.display = 'block';
    }

    showLoginForm() {
        document.querySelector('.register-container').style.display = 'none';
        document.querySelector('.login-container').style.display = 'block';
    }

    async handleLogin() {
        const formData = new FormData(document.getElementById('loginForm'));
        const password = formData.get('password');

        if (!this.isValidPassword(password)) {
            this.showError('Invalid Password', 'Password must be at least 8 characters long and include both letters and numbers.');
            return;
        }

        const loginData = {
            username: formData.get('username'),
            password
        };

        try {
            const endpoint = this.currentRole === 'teacher' ? '/api/teachers/login' : '/api/students/login';
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(loginData)
            });

            const result = await response.json();

            if (response.ok) {
                const tokenKey = this.currentRole === 'teacher' ? 'teacherToken' : 'studentToken';
                localStorage.setItem(tokenKey, result.token);

                // Redirect based on role
                if (this.currentRole === 'teacher') {
                    window.location.href = '/teacher-dashboard';
                } else {
                    window.location.href = '/student-dashboard';
                }
            } else {
                this.showError('Login Failed', result.message);
            }

        } catch (error) {
            console.error('Login error:', error);
            this.showError('Connection Error', 'Failed to connect to server. Please try again.');
        }
    }

    async handleRegister() {
        const formData = new FormData(document.getElementById('registerForm'));
        const password = formData.get('password');
        const confirmPassword = formData.get('confirmPassword');
        const email = formData.get('email');

        // ✅ Password validation
        if (!this.isValidPassword(password)) {
            this.showError('Invalid Password', 'Password must be at least 8 characters long and include both letters and numbers.');
            return;
        }

        if (password !== confirmPassword) {
            this.showError('Registration Failed', 'Passwords do not match.');
            return;
        }

        // ✅ Email validation
        if (!this.isValidEmail(email)) {
            this.showError('Invalid Email', 'Please enter a valid email address.');
            return;
        }

        // ✅ Phone validation (teacher: phone, student: contactNumber)
        if (this.currentRole === 'teacher') {
            const phone = formData.get('phone');
            if (!this.isValidPhone(phone)) {
                this.showError('Invalid Phone', 'Phone number must be exactly 10 digits.');
                return;
            }
        } else {
            const contactNumber = formData.get('contactNumber');
            if (!this.isValidPhone(contactNumber)) {
                this.showError('Invalid Contact Number', 'Contact number must be exactly 10 digits.');
                return;
            }
        }

        // Prepare registration data
        const registerData = {
            username: formData.get('username'),
            email,
            password
        };

        if (this.currentRole === 'teacher') {
            Object.assign(registerData, {
                firstName: formData.get('firstName'),
                lastName: formData.get('lastName'),
                phone: formData.get('phone'),
                school: formData.get('school'),
                experience: formData.get('experience')
            });
        } else {
            Object.assign(registerData, {
                fullName: formData.get('fullName'),
                dateOfBirth: formData.get('dateOfBirth'),
                domain: formData.get('domain'),
                contactNumber: formData.get('contactNumber'),
                gender: formData.get('gender')
            });
        }

        try {
            const endpoint = this.currentRole === 'teacher' ? '/api/teachers/register' : '/api/students/register';
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(registerData)
            });

            const result = await response.json();

            if (response.ok) {
                alert('Registration successful! Please login with your credentials.');
                this.showLoginForm();
                document.getElementById('registerForm').reset();
            } else {
                this.showError('Registration Failed', result.message);
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showError('Connection Error', 'Failed to connect to server. Please try again.');
        }
    }

    // ✅ Validation helpers
    isValidPassword(password) {
        const regex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
        return regex.test(password);
    }

    isValidEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    }

    isValidPhone(phone) {
        const regex = /^[0-9]{10}$/;
        return regex.test(phone);
    }

    showError(title, message) {
        document.getElementById('errorTitle').textContent = title;
        document.getElementById('errorMessage').textContent = message;
        document.getElementById('errorModal').style.display = 'block';
    }

    closeErrorModal() {
        document.getElementById('errorModal').style.display = 'none';
    }
}

// Global
function closeErrorModal() {
    loginInterface.closeErrorModal();
}

// Init
let loginInterface;
document.addEventListener('DOMContentLoaded', () => {
    loginInterface = new LoginInterface();
});