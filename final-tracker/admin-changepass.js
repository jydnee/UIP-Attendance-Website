document.addEventListener('DOMContentLoaded', function() {
    
    // --- INITIAL SETUP ---
    populateHeaderProfile();
    pingActivity();
    setInterval(pingActivity, 60000);
    setupEventListeners();
    
    // --- EVENT LISTENER SETUP ---
    function setupEventListeners() {
        const form = document.getElementById('changePasswordForm');
        if (form) {
            form.addEventListener('submit', handleFormSubmit);
        }

        document.getElementById('newPassword')?.addEventListener('input', validatePasswordRequirements);
        document.getElementById('confirmPassword')?.addEventListener('input', validatePasswordMatch);

        ['currentPassword', 'newPassword', 'confirmPassword'].forEach(id => {
            document.getElementById(id)?.addEventListener('focus', () => clearValidation(id));
        });

        document.querySelectorAll('.toggle-password').forEach(icon => {
            icon.addEventListener('click', () => togglePasswordVisibility(icon));
        });
        
        // Header dropdown and logout
        const userProfile = document.querySelector('.user-profile');
        const userDropdown = document.getElementById('userDropdown');
        const logoutBtn = document.getElementById('logoutBtn');

        if (userProfile) { userProfile.addEventListener('click', (e) => { e.stopPropagation(); userDropdown?.classList.toggle('show'); }); }
        document.addEventListener('click', () => { userDropdown?.classList.remove('show'); });
        if (logoutBtn) { logoutBtn.addEventListener('click', handleLogout); }

        // Sidebar active link
        const currentPage = window.location.pathname.split("/").pop();
        const sidebarLinks = document.querySelectorAll('.sidebar-links a');
        sidebarLinks.forEach(link => {
            if (link.getAttribute('href') === currentPage) {
                link.classList.add('active');
            }
        });
    }

    // --- CORE LOGIC ---
    async function handleFormSubmit(e) {
        e.preventDefault();
        const currentPassword = document.getElementById('currentPassword').value.trim();
        const newPassword = document.getElementById('newPassword').value.trim();
        const confirmPassword = document.getElementById('confirmPassword').value.trim();
        const submitBtn = document.getElementById('submitBtn');

        if (!validateAllFields(currentPassword, newPassword, confirmPassword)) {
            showToast('Please fix the errors above', 'error');
            return;
        }

        submitBtn.classList.add('loading');
        submitBtn.disabled = true;

        try {
            const response = await fetch('api_change_password.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ currentPassword, newPassword })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.message || 'An error occurred.');
            
            showToast(result.message, 'success');
            resetForm();
        } catch (error) {
            showToast(error.message, 'error');
            if (error.message.toLowerCase().includes('current password')) {
                showError('currentPassword', 'Current password is incorrect');
            }
        } finally {
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
        }
    }
    
    async function handleLogout(e) {
        e.preventDefault();
        const userToLogOut = JSON.parse(localStorage.getItem('loggedInUser'));
        if (userToLogOut) {
            try {
                await fetch('api_logout.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: userToLogOut.id })
                });
            } catch (error) { console.error("Logout API call failed:", error); }
        }
        localStorage.clear();
        window.location.href = 'signin.html';
    }
    
    // --- VALIDATION FUNCTIONS ---
    function validateAllFields(current, newPass, confirm) {
        let isValid = true;
        ['currentPassword', 'newPassword', 'confirmPassword'].forEach(clearValidation);
        if (!current) { showError('currentPassword', 'Current password is required'); isValid = false; }
        if (!newPass) { showError('newPassword', 'New password is required'); isValid = false; } 
        else if (!checkPasswordRequirements(newPass)) { showError('newPassword', 'Password does not meet requirements'); isValid = false; }
        if (!confirm) { showError('confirmPassword', 'Please confirm your new password'); isValid = false; } 
        else if (newPass && newPass !== confirm) { showError('confirmPassword', 'Passwords do not match'); isValid = false; } 
        else if (newPass) { showSuccess('confirmPassword', 'Passwords match!');}
        return isValid;
    }

    function validatePasswordRequirements() {
        const password = this.value;
        checkPasswordRequirements(password);
    }
    
    function validatePasswordMatch() {
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = this.value;
        clearValidation('confirmPassword');
        if (confirmPassword) {
            if (newPassword === confirmPassword) {
                showSuccess('confirmPassword', 'Passwords match!');
            } else {
                showError('confirmPassword', 'Passwords do not match');
            }
        }
    }

    // --- HELPER & UI FUNCTIONS ---
    function resetForm() {
        document.getElementById('changePasswordForm').reset();
        ['currentPassword', 'newPassword', 'confirmPassword'].forEach(clearValidation);
        document.querySelectorAll('.requirement').forEach(req => {
            req.classList.remove('valid');
            req.querySelector('i')?.classList.replace('fa-check', 'fa-times');
        });
    }

    function togglePasswordVisibility(icon) {
        const targetId = icon.getAttribute('data-target');
        const input = document.getElementById(targetId);
        if (input) {
            const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
            input.setAttribute('type', type);
            icon.classList.toggle('fa-eye');
            icon.classList.toggle('fa-eye-slash');
        }
    }

    function checkPasswordRequirements(password) {
        const requirements = {
            lengthReq: /^.{8,}$/.test(password),
            uppercaseReq: /[A-Z]/.test(password),
            lowercaseReq: /[a-z]/.test(password),
            numberReq: /\d/.test(password),
            specialReq: /[@$!%*?&]/.test(password)
        };
        Object.keys(requirements).forEach(reqId => {
            const element = document.getElementById(reqId);
            const icon = element.querySelector('i');
            if (requirements[reqId]) {
                element.classList.add('valid');
                icon.classList.replace('fa-times', 'fa-check');
            } else {
                element.classList.remove('valid');
                icon.classList.replace('fa-check', 'fa-times');
            }
        });
        return Object.values(requirements).every(Boolean);
    }

    function showError(inputId, message) {
        clearValidation(inputId);
        document.getElementById(inputId)?.classList.add('error');
        const errorElement = document.getElementById(inputId + 'Error');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.classList.add('show');
        }
    }

    function showSuccess(inputId, message = '') {
        clearValidation(inputId);
        document.getElementById(inputId)?.classList.add('success');
        const successElement = document.getElementById(inputId + 'Success');
        if (successElement && message) {
            successElement.textContent = message;
            successElement.classList.add('show');
        }
    }

    function clearValidation(inputId) {
        document.getElementById(inputId)?.classList.remove('error', 'success');
        document.getElementById(inputId + 'Error')?.classList.remove('show');
        document.getElementById(inputId + 'Success')?.classList.remove('show');
    }

    function showToast(message, type = 'success') {
        document.querySelectorAll('.toast').forEach(toast => toast.remove());
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `<i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-times-circle'}"></i> ${message}`;
        document.body.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 100);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }

    function populateHeaderProfile() {
        const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));
        if (!loggedInUser) {
            window.location.href = 'signin.html';
            return;
        }
        document.getElementById('userName').textContent = loggedInUser.full_name;
        document.getElementById('userRole').textContent = loggedInUser.role.charAt(0).toUpperCase() + loggedInUser.role.slice(1);
        const userAvatarDiv = document.getElementById('userAvatar');
        if (userAvatarDiv) {
            if (loggedInUser.picture_path && loggedInUser.picture_path.trim() !== '') {
                userAvatarDiv.innerHTML = `<img src="${loggedInUser.picture_path}" alt="Profile">`;
            } else {
                const nameParts = loggedInUser.full_name.split(' ');
                const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : nameParts[0][0];
                userAvatarDiv.textContent = initials.toUpperCase();
            }
        }
    }

    async function pingActivity() {
        const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));
        if (!loggedInUser) return;
        try {
            await fetch('api_ping.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: loggedInUser.id })
            });
        } catch (error) {
            console.error('Ping failed:', error);
        }
    }
});