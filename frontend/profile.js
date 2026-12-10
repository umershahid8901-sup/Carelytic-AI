// Profile Management Logic
document.addEventListener('DOMContentLoaded', () => {
    const currentUser = getCurrentUser();

    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    // Load profile data
    loadProfileData(currentUser);

    // Profile picture upload
    const profilePicInput = document.getElementById('profile-pic-input');
    if (profilePicInput) {
        profilePicInput.addEventListener('change', handleProfilePicUpload);
    }

    // Profile form submission
    const profileForm = document.getElementById('profile-form');
    if (profileForm) {
        profileForm.addEventListener('submit', handleProfileUpdate);
    }

    // Password form submission
    const passwordForm = document.getElementById('password-form');
    if (passwordForm) {
        passwordForm.addEventListener('submit', handlePasswordChange);
    }

    // Load settings
    loadSettings(currentUser);
});

function loadProfileData(user) {
    // Set user name in nav
    const userNameEl = document.getElementById('user-name');
    if (userNameEl) userNameEl.textContent = user.name;

    // Set profile name
    document.getElementById('profile-name').textContent = user.name;

    // Load profile picture if exists
    if (user.profilePicture) {
        const preview = document.getElementById('profile-pic-preview');
        preview.innerHTML = `<img src="${user.profilePicture}" style="width: 100%; height: 100%; object-fit: cover;">`;
    }

    // Fill form fields
    document.getElementById('edit-name').value = user.name || '';
    document.getElementById('edit-email').value = user.email || '';
    document.getElementById('edit-phone').value = user.phone || '';
    document.getElementById('edit-dob').value = user.dob || '';
    document.getElementById('edit-gender').value = user.gender || '';
}

function handleProfilePicUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Check file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
        showMessage('Image size should be less than 2MB', 'error');
        return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
        showMessage('Please upload an image file', 'error');
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        const imageData = event.target.result;

        // Update preview
        const preview = document.getElementById('profile-pic-preview');
        preview.innerHTML = `<img src="${imageData}" style="width: 100%; height: 100%; object-fit: cover;">`;

        // Save to user data
        updateUserData({ profilePicture: imageData });

        showMessage('Profile picture updated successfully!', 'success');
    };

    reader.readAsDataURL(file);
}

function removeProfilePic() {
    if (!confirm('Remove profile picture?')) return;

    const preview = document.getElementById('profile-pic-preview');
    preview.innerHTML = '👤';

    updateUserData({ profilePicture: null });

    showMessage('Profile picture removed', 'success');
}

function handleProfileUpdate(e) {
    e.preventDefault();

    const name = document.getElementById('edit-name').value;
    const email = document.getElementById('edit-email').value;
    const phone = document.getElementById('edit-phone').value;
    const dob = document.getElementById('edit-dob').value;
    const gender = document.getElementById('edit-gender').value;

    const currentUser = getCurrentUser();

    (async () => {
        try {
            const res = await fetch('http://127.0.0.1:8080/api/update-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: currentUser.id, name, email })
            });
            const data = await res.json();

            if (!res.ok) {
                showMessage(data.error || 'Could not update profile', 'error');
                return;
            }

            // Merge server-confirmed fields + client-only fields (phone/dob/gender)
            updateUserData({ ...data.user, phone, dob, gender });

            document.getElementById('profile-name').textContent = name;
            const navName = document.getElementById('user-name');
            if (navName) navName.textContent = name;

            showMessage('Profile updated successfully!', 'success');
        } catch (err) {
            // Offline fallback: keep the change locally only
            updateUserData({ name, email, phone, dob, gender });
            document.getElementById('profile-name').textContent = name;
            const navName = document.getElementById('user-name');
            if (navName) navName.textContent = name;
            showMessage('Saved locally (server unreachable).', 'error');
        }
    })();
}

function handlePasswordChange(e) {
    e.preventDefault();

    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    const currentUser = getCurrentUser();

    // Check if new passwords match
    if (newPassword !== confirmPassword) {
        showMessage('New passwords do not match', 'error');
        return;
    }

    // Check password length
    if (newPassword.length < 6) {
        showMessage('Password must be at least 6 characters', 'error');
        return;
    }

    (async () => {
        try {
            const res = await fetch('http://127.0.0.1:8080/api/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: currentUser.id,
                    current_password: currentPassword,
                    new_password: newPassword
                })
            });
            const data = await res.json();

            if (!res.ok) {
                showMessage(data.error || 'Could not change password', 'error');
                return;
            }

            document.getElementById('password-form').reset();
            showMessage('Password changed successfully!', 'success');
        } catch (err) {
            showMessage('Server unreachable. Could not change password.', 'error');
        }
    })();
}

function loadSettings(user) {
    // Load saved settings or use defaults
    const settings = user.settings || {
        emailNotifications: false,
        medReminders: true,
        reportAlerts: true
    };

    document.getElementById('email-notifications').checked = settings.emailNotifications;
    document.getElementById('med-reminders').checked = settings.medReminders;
    document.getElementById('report-alerts').checked = settings.reportAlerts;
}

function saveSettings() {
    const settings = {
        emailNotifications: document.getElementById('email-notifications').checked,
        medReminders: document.getElementById('med-reminders').checked,
        reportAlerts: document.getElementById('report-alerts').checked
    };

    updateUserData({ settings });

    showMessage('Settings saved successfully!', 'success');
}

function deleteAccount() {
    const confirmation = prompt('Type "DELETE" to confirm account deletion:');

    if (confirmation !== 'DELETE') {
        showMessage('Account deletion cancelled', 'error');
        return;
    }

    const currentUser = getCurrentUser();

    // Remove user from users array
    let users = JSON.parse(localStorage.getItem('users') || '[]');
    users = users.filter(u => u.id !== currentUser.id);
    localStorage.setItem('users', JSON.stringify(users));

    // Clear current user
    localStorage.removeItem('currentUser');

    showMessage('Account deleted. Redirecting...', 'success');

    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}

function showMessage(text, type) {
    const messageDiv = document.getElementById('message');
    if (!messageDiv) return;

    messageDiv.textContent = text;
    messageDiv.style.display = 'block';
    messageDiv.style.background = type === 'error' ? '#fee2e2' : '#d1fae5';
    messageDiv.style.color = type === 'error' ? '#dc2626' : '#059669';
    messageDiv.style.border = `1px solid ${type === 'error' ? '#fca5a5' : '#6ee7b7'}`;

    // Auto hide after 5 seconds
    setTimeout(() => {
        messageDiv.style.display = 'none';
    }, 5000);
}
