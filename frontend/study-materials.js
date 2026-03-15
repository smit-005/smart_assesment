// Search functionality
function toggleSearch() {
    const searchContainer = document.getElementById('searchContainer');
    const searchInput = document.getElementById('searchInput');

    if (searchContainer.style.display === 'none' || !searchContainer.style.display) {
        searchContainer.style.display = 'block';
        searchInput.focus();
    } else {
        searchContainer.style.display = 'none';
        searchInput.value = '';
        showAllStates();
    }
}


function updateAuthUI() {
    const authLink = document.getElementById('auth-link');
    const homeLink = document.getElementById('home-link');

    const teacherToken = localStorage.getItem('teacherToken');
    const studentToken = localStorage.getItem('studentToken');

    // Update Home link dynamically
    if (teacherToken) {
        homeLink.href = '/teacher-dashboard';
        homeLink.textContent = 'Teacher Dashboard';
    } else if (studentToken) {
        homeLink.href = '/student-dashboard';
        homeLink.textContent = 'Student Dashboard';
    } else {
        homeLink.href = '/home';
        homeLink.textContent = 'Home';
    }

    // Update auth link dynamically
    if (teacherToken || studentToken) {
        authLink.textContent = 'Logout';
        authLink.href = '#';
        authLink.onclick = (e) => {
            e.preventDefault();
            logout();
        };
    } else {
        authLink.textContent = 'Login';
        authLink.href = '/login'; // replace with your login page
        authLink.onclick = null;  // remove previous click handler
    }
}



function logout() {
    localStorage.removeItem('teacherToken');
    localStorage.removeItem('studentToken');
    localStorage.removeItem('currentQuiz');
    updateAuthUI();
    window.location.href = '/home'; // redirect after logout
}

document.addEventListener('DOMContentLoaded', function () {
    updateAuthUI();
});

function searchStates() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const stateEntries = document.querySelectorAll('.state-entry');

    stateEntries.forEach(entry => {
        const stateName = entry.querySelector('.state-title').textContent.toLowerCase();
        if (stateName.includes(searchTerm)) {
            entry.style.display = 'flex';
        } else {
            entry.style.display = 'none';
        }
    });
}

function showAllStates() {
    const stateEntries = document.querySelectorAll('.state-entry');
    stateEntries.forEach(entry => {
        entry.style.display = 'flex';
    });
}

// Add entrance animations
document.addEventListener('DOMContentLoaded', function () {
    const cards = document.querySelectorAll('.state-entry');
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(50px)';
        card.style.transition = 'all 0.8s ease';

        setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, index * 150);
    });
});

// Add random color changes to floating shapes
setInterval(() => {
    document.querySelectorAll('.floating-shape').forEach(shape => {
        const colors = ['var(--coral-pink)', 'var(--sunny-yellow)', 'var(--bright-green)', 'var(--sky-blue)', 'var(--light-purple)'];
        shape.style.color = colors[Math.floor(Math.random() * colors.length)];
    });
}, 3000);