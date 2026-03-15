class ProfilePage {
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
        // Edit profile button
        document.getElementById('editProfileBtn').addEventListener('click', () => {
            this.showEditProfileModal();
        });

        // Change password button
        document.getElementById('changePasswordBtn').addEventListener('click', () => {
            this.showChangePasswordModal();
        });

        // Modal close buttons
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', () => {
                this.closeAllModals();
            });
        });

        // Cancel buttons
        document.getElementById('cancelEditBtn').addEventListener('click', () => {
            this.closeAllModals();
        });

        document.getElementById('cancelPasswordBtn').addEventListener('click', () => {
            this.closeAllModals();
        });

        // Form submissions
        document.getElementById('editProfileForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleEditProfile();
        });

        document.getElementById('changePasswordForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleChangePassword();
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
                if (hamburger) hamburger.classList.remove('active');
                if (navMenu) navMenu.classList.remove('active');
            });
        });
    }

    // central place to determine role (uses explicit "role" key if present, else tokens)
    getStoredRole() {
        const role = localStorage.getItem('role');
        if (role === 'teacher' || role === 'student') return role;

        if (localStorage.getItem('teacherToken')) return 'teacher';
        if (localStorage.getItem('studentToken')) return 'student';
        return null;
    }

    checkAuth() {
        const role = this.getStoredRole();

        if (!role) {
            // Redirect to login if not authenticated
            window.location.href = '/login';
            return;
        }

        this.userRole = role;

        // set currentUser from token if available
        const token = this.userRole === 'teacher' ? localStorage.getItem('teacherToken') : localStorage.getItem('studentToken');
        if (token) {
            this.currentUser = this.decodeToken(token);
        } else {
            this.currentUser = null;
        }

        this.updateAuthUI();
        this.loadProfileInfo();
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

    // update navbar and auth link depending on role
    updateAuthUI() {
        const authLink = document.getElementById('auth-link');
        const homeLink = document.getElementById('home-link');

        if (!authLink || !homeLink) return;

        // make auth link say Logout
        authLink.textContent = 'Logout';
        authLink.href = '#';
        authLink.onclick = (e) => {
            e.preventDefault();
            this.logout();
        };

        // 🔹 change the Home link text + route by role
        if (this.userRole === 'teacher') {
            homeLink.textContent = 'Teacher Dashboard';
            homeLink.href = '/teacher-dashboard';
        } else if (this.userRole === 'student') {
            homeLink.textContent = 'Student Dashboard';
            homeLink.href = '/student-dashboard';
        } else {
            // fallback for guests if you ever reuse the method after logout
            homeLink.textContent = 'Dashboard';
            homeLink.href = '/home';
        }

        // keep the rest of your role-specific nav logic
        this.updateRoleLink();
    }


    // Insert or update the role-based nav link robustly
    updateRoleLink() {
        const role = this.userRole;
        if (!role) return;

        const roleContainer = document.getElementById('role-link');
        const navMenu = document.querySelector('.nav-menu');

        // desired anchor markup
        const anchorHTML = role === 'teacher'
            ? `<a href="/statistics" class="nav-link" id="role-nav-link">Statistics</a>`
            : `<a href="/study-materials" class="nav-link" id="role-nav-link">Study Materials</a>`;

        if (roleContainer) {
            roleContainer.innerHTML = anchorHTML;
            return;
        }

        // fallback: try to find existing study-materials or statistics anchor and update it
        const existingStudy = document.querySelector('.nav-menu a[href="/study-materials"]');
        const existingStats = document.querySelector('.nav-menu a[href="/statistics"]');

        if (existingStudy || existingStats) {
            const node = existingStudy || existingStats;
            node.textContent = role === 'teacher' ? 'Statistics' : 'Study Materials';
            node.href = role === 'teacher' ? '/statistics' : '/study-materials';
            node.id = 'role-nav-link';
            return;
        }

        // final fallback: create a new li and insert it before the auth item (if present) or append
        if (navMenu) {
            const li = document.createElement('li');
            li.className = 'nav-item';
            li.id = 'role-link';
            li.innerHTML = anchorHTML;

            const authItem = document.getElementById('auth-item');
            if (authItem && authItem.parentNode) {
                authItem.parentNode.insertBefore(li, authItem);
            } else {
                navMenu.appendChild(li);
            }
        }
    }

    async loadProfileInfo() {
        try {
            const endpoint = this.userRole === 'teacher' ? '/api/teachers/profile' : '/api/students/profile';
            const token = this.userRole === 'teacher' ? localStorage.getItem('teacherToken') : localStorage.getItem('studentToken');

            const response = await fetch(endpoint, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const userData = await response.json();
                this.displayProfileInfo(userData);
            } else {
                // Fallback to token data if API call fails
                this.displayProfileInfo(this.currentUser);
            }
        } catch (error) {
            console.error('Error loading profile:', error);
            // Fallback to token data if API call fails
            this.displayProfileInfo(this.currentUser);
        }

    }

    displayProfileInfo(userData) {
        const profileInfo = document.getElementById('profileInfo');

        if (this.userRole === 'teacher') {
            profileInfo.innerHTML = `
                <div class="profile-field">
                    <span class="profile-label">Username:</span>
                    <span class="profile-value">${userData?.username || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Email:</span>
                    <span class="profile-value">${userData?.email || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">First Name:</span>
                    <span class="profile-value">${userData?.firstName || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Last Name:</span>
                    <span class="profile-value">${userData?.lastName || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Phone:</span>
                    <span class="profile-value">${userData?.phone || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">School:</span>
                    <span class="profile-value">${userData?.school || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Experience:</span>
                    <span class="profile-value">${userData?.experience ? userData.experience + ' years' : 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Role:</span>
                    <span class="profile-value">Teacher</span>
                </div>
            `;
        } else {
            profileInfo.innerHTML = `
                <div class="profile-field">
                    <span class="profile-label">Username:</span>
                    <span class="profile-value">${userData?.username || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Email:</span>
                    <span class="profile-value">${userData?.email || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Full Name:</span>
                    <span class="profile-value">${userData?.fullName || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Date of Birth:</span>
                    <span class="profile-value">${userData?.dateOfBirth ? new Date(userData.dateOfBirth).toLocaleDateString() : 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Domain:</span>
                    <span class="profile-value">${userData?.domain || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Contact Number:</span>
                    <span class="profile-value">${userData?.contactNumber || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Gender:</span>
                    <span class="profile-value">${userData?.gender || 'N/A'}</span>
                </div>
                <div class="profile-field">
                    <span class="profile-label">Role:</span>
                    <span class="profile-value">Student</span>
                </div>
            `;
        }
    }

    showEditProfileModal() {
        const modal = document.getElementById('editProfileModal');

        // Populate form fields (use optional chaining to avoid crashes)
        document.getElementById('editUsername').value = this.currentUser?.username || '';
        document.getElementById('editEmail').value = this.currentUser?.email || '';

        if (this.userRole === 'teacher') {
            document.getElementById('editFirstName').value = this.currentUser?.firstName || '';
            document.getElementById('editLastName').value = this.currentUser?.lastName || '';
            document.getElementById('editPhone').value = this.currentUser?.phone || '';
            document.getElementById('editSchool').value = this.currentUser?.school || '';
            document.getElementById('editExperience').value = this.currentUser?.experience || '';

            // Show teacher fields, hide student fields
            document.querySelectorAll('.teacher-field').forEach(field => {
                field.classList.add('show');
            });
            document.querySelectorAll('.student-field').forEach(field => {
                field.classList.remove('show');
            });
        } else {
            document.getElementById('editFullName').value = this.currentUser?.fullName || '';
            document.getElementById('editDateOfBirth').value = this.currentUser?.dateOfBirth ? this.currentUser.dateOfBirth.split('T')[0] : '';
            document.getElementById('editDomain').value = this.currentUser?.domain || '';
            document.getElementById('editContactNumber').value = this.currentUser?.contactNumber || '';
            document.getElementById('editGender').value = this.currentUser?.gender || '';

            // Show student fields, hide teacher fields
            document.querySelectorAll('.student-field').forEach(field => {
                field.classList.add('show');
            });
            document.querySelectorAll('.teacher-field').forEach(field => {
                field.classList.remove('show');
            });
        }

        modal.style.display = 'block';
    }

    showChangePasswordModal() {
        document.getElementById('changePasswordModal').style.display = 'block';
    }

    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });

        // Reset forms
        document.getElementById('editProfileForm').reset();
        document.getElementById('changePasswordForm').reset();
    }

    async handleEditProfile() {
        const formData = new FormData(document.getElementById('editProfileForm'));
        const updateData = {
            username: formData.get('username'),
            email: formData.get('email')
        };

        if (this.userRole === 'teacher') {
            updateData.firstName = formData.get('firstName');
            updateData.lastName = formData.get('lastName');
            updateData.phone = formData.get('phone');
            updateData.school = formData.get('school');
            updateData.experience = formData.get('experience');
        } else {
            updateData.fullName = formData.get('fullName');
            updateData.dateOfBirth = formData.get('dateOfBirth');
            updateData.domain = formData.get('domain');
            updateData.contactNumber = formData.get('contactNumber');
            updateData.gender = formData.get('gender');
        }

        try {
            const endpoint = this.userRole === 'teacher' ? '/api/teachers/profile' : '/api/students/profile';
            const token = this.userRole === 'teacher' ? localStorage.getItem('teacherToken') : localStorage.getItem('studentToken');

            const response = await fetch(endpoint, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(updateData)
            });

            if (response.ok) {
                const updatedUser = await response.json();
                // Update current user data
                this.currentUser = { ...this.currentUser, ...updatedUser };
                alert('Profile updated successfully!');
                this.closeAllModals();
                // Refresh profile info
                this.loadProfileInfo();
            } else {
                const error = await response.json();
                alert(`Failed to update profile: ${error.message}`);
            }
        } catch (error) {
            console.error('Profile update error:', error);
            alert('Failed to update profile. Please try again.');
        }
    }

    async handleChangePassword() {
        const formData = new FormData(document.getElementById('changePasswordForm'));
        const passwordData = {
            currentPassword: formData.get('currentPassword'),
            newPassword: formData.get('newPassword'),
            confirmPassword: formData.get('confirmPassword')
        };

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            alert('New passwords do not match!');
            return;
        }

        try {
            const endpoint = this.userRole === 'teacher' ? '/api/teachers/change-password' : '/api/students/change-password';
            const token = this.userRole === 'teacher' ? localStorage.getItem('teacherToken') : localStorage.getItem('studentToken');

            const response = await fetch(endpoint, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    currentPassword: passwordData.currentPassword,
                    newPassword: passwordData.newPassword
                })
            });

            if (response.ok) {
                alert('Password changed successfully!');
                this.closeAllModals();
            } else {
                const error = await response.json();
                alert(`Failed to change password: ${error.message}`);
            }
        } catch (error) {
            console.error('Password change error:', error);
            alert('Failed to change password. Please try again.');
        }
    }

    logout() {
        localStorage.removeItem('teacherToken');
        localStorage.removeItem('studentToken');
        localStorage.removeItem('currentQuiz');
        localStorage.removeItem('role'); // optional cleanup if you stored role explicitly
        window.location.href = '/home';
    }
}

// Initialize profile page when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    new ProfilePage();
});
