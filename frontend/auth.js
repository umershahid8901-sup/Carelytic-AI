// Authentication System using Backend API

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const showSignup = document.getElementById('show-signup');
    const showLogin = document.getElementById('show-login');
    const messageDiv = document.getElementById('message');

    // Check if user is already logged in
    checkAuth();

    // Toggle between login and signup forms
    if (showSignup && showLogin) {
        showSignup.onclick = (e) => {
            e.preventDefault();
            loginForm.style.display = 'none';
            signupForm.style.display = 'block';
            hideMessage();
        };

        showLogin.onclick = (e) => {
            e.preventDefault();
            signupForm.style.display = 'none';
            loginForm.style.display = 'block';
            hideMessage();
        };
    }

    // Handle Signup
    if (signupForm) {
        signupForm.onsubmit = async (e) => {
            e.preventDefault();

            const name = document.getElementById('signup-name').value;
            const email = document.getElementById('signup-email').value;
            const password = document.getElementById('signup-password').value;
            const confirm = document.getElementById('signup-confirm').value;

            if (password !== confirm) {
                showMessage('Passwords do not match!', 'error');
                return;
            }

            if (password.length < 6) {
                showMessage('Password must be at least 6 characters!', 'error');
                return;
            }

            try {
                const response = await fetch('http://127.0.0.1:8080/api/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ name, email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    showMessage('Account created! Redirecting...', 'success');
                    localStorage.setItem('currentUser', JSON.stringify(data.user));
                    setTimeout(() => { window.location.href = 'dashboard.html'; }, 1000);
                } else {
                    showMessage(data.error || 'Registration failed', 'error');
                }
            } catch (err) {
                showMessage('Network error. Check backend server.', 'error');
            }
        };
    }

    // Handle Login
    if (loginForm) {
        loginForm.onsubmit = async (e) => {
            e.preventDefault();

            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;

            try {
                const response = await fetch('http://127.0.0.1:8080/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

                const data = await response.json();

                if (response.ok) {
                    showMessage('Login successful! Redirecting...', 'success');
                    localStorage.setItem('currentUser', JSON.stringify(data.user));
                    setTimeout(() => { window.location.href = 'dashboard.html'; }, 1000);
                } else {
                    showMessage(data.error || 'Invalid credentials', 'error');
                }
            } catch (err) {
                showMessage('Network error. Check backend server.', 'error');
            }
        };
    }

    // Helper Functions
    function showMessage(text, type) {
        if (!messageDiv) return;
        messageDiv.textContent = text;
        messageDiv.style.display = 'block';
        messageDiv.style.background = type === 'error' ? '#fee2e2' : '#d1fae5';
        messageDiv.style.color = type === 'error' ? '#dc2626' : '#059669';
        messageDiv.style.border = `1px solid ${type === 'error' ? '#fca5a5' : '#6ee7b7'}`;
    }

    function hideMessage() {
        if (messageDiv) messageDiv.style.display = 'none';
    }

    function checkAuth() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        const currentPage = window.location.pathname.split('/').pop();

        if (currentUser && currentPage === 'login.html') {
            window.location.href = 'dashboard.html';
        }

        if (!currentUser && currentPage === 'dashboard.html') {
            window.location.href = 'login.html';
        }

        // Dynamic Navbar Update
        if (currentUser) {
            const loginLinks = document.querySelectorAll('a[href="login.html"]');
            loginLinks.forEach(link => {
                if (link.textContent.includes('Login')) {
                    const navItem = document.createElement('div');
                    navItem.style.display = 'flex';
                    navItem.style.alignItems = 'center';
                    navItem.style.gap = '1rem';
                    navItem.innerHTML = `<a href="dashboard.html" style="color: var(--primary); font-weight: 600; text-decoration: none;">👤 ${currentUser.name}</a>
                    <button onclick="logout()" class="btn-primary" style="padding: 0.4rem 1rem; margin: 0;">Logout</button>`;
                    link.parentNode.replaceChild(navItem, link);
                }
            });
        }
    }
});

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

function getCurrentUser() {
    return JSON.parse(localStorage.getItem('currentUser'));
}

window.updateUserData = function(newData) {
    let currentUser = getCurrentUser() || {};
    Object.assign(currentUser, newData);
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
};
