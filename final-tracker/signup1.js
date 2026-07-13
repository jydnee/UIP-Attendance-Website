window.addEventListener('load', () => {
    document.body.classList.add('fade-in-on-load');
});

document.addEventListener("DOMContentLoaded", function() {

    // --- ELEMENT SELECTION ---
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const mobileInput = document.getElementById("mobile");
    const birthdayInput = document.getElementById("birthday");
    const togglePasswordIcon = document.querySelector(".toggle-password");
    const nextBtn = document.getElementById("nextBtn");
    const backBtn = document.getElementById("backBtn");
    const signInBtn = document.querySelector(".sign-in-btn");
    const passwordMessage = document.getElementById("password-message");

    // --- MODAL ---
    const customAlertModal = document.getElementById('customAlertModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessageContainer = document.getElementById('modalMessageContainer');
    const modalOkBtn = document.getElementById('modalOkBtn');

    // --- MODAL HELPER FUNCTION ---
    function showCustomAlert(title, messages) {
        modalTitle.textContent = title;
        // Create a <p> tag for each message for better formatting
        modalMessageContainer.innerHTML = messages.map(msg => `<p>${msg}</p>`).join('');
        
        customAlertModal.style.display = 'flex';
        setTimeout(() => {
            customAlertModal.classList.add('show');
        }, 10); // Small delay to allow CSS transition
    }

    function hideCustomAlert() {
        customAlertModal.classList.remove('show');
        setTimeout(() => {
            customAlertModal.style.display = 'none';
        }, 300); // Wait for fade out animation to finish
    }

    // Add event listener to the modal's OK button
    modalOkBtn.addEventListener('click', hideCustomAlert);

    // --- DATA HANDLING ---
    function saveInputValues() {
        localStorage.setItem("email", emailInput.value);
        localStorage.setItem("password", passwordInput.value);
        localStorage.setItem("mobile", mobileInput.value);
        localStorage.setItem("birthday", birthdayInput.value);
    }

    function loadInputValues() {
        emailInput.value = localStorage.getItem("email") || "";
        passwordInput.value = localStorage.getItem("password") || "";
        mobileInput.value = localStorage.getItem("mobile") || "";
        birthdayInput.value = localStorage.getItem("birthday") || "";
        
        if (passwordInput.value) {
            updatePasswordFeedback();
        }
    }

    // --- VALIDATION LOGIC ---
    function isPasswordStrong(password) {
        const hasLower = /[a-z]/.test(password);
        const hasUpper = /[A-Z]/.test(password);
        const hasNumber = /\d/.test(password);
        const hasSpecial = /[@#$%&*]/.test(password);
        const hasValidLength = password.length >= 8 && password.length <= 25;

        return hasValidLength && hasUpper && hasLower && hasNumber && hasSpecial;
    }

    function updatePasswordFeedback() {
        const password = passwordInput.value;

        if (password.length === 0) {
            passwordMessage.classList.remove('visible');
            return;
        }
        passwordMessage.classList.add('visible');

        if (isPasswordStrong(password)) {
            passwordMessage.textContent = "✓ Your password is strong";
            passwordMessage.className = 'visible valid';
        } else {
            passwordMessage.textContent = "Your password is not strong yet";
            passwordMessage.className = 'visible invalid';
        }
    }
    
    function validateAndGetErrorMessages() {
        const errors = [];
        [emailInput, passwordInput, mobileInput, birthdayInput].forEach(input => {
            if(input) input.classList.remove('error');
        });

        const emailPattern = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
        if (emailInput.value.trim() === '') {
            errors.push('Please enter your email address.');
            emailInput.classList.add('error');
        } else if (!emailPattern.test(emailInput.value)) {
            errors.push('Please enter a valid Gmail address.');
            emailInput.classList.add('error');
        }

        if (!isPasswordStrong(passwordInput.value)) {
            errors.push('Password does not meet all requirements.');
            passwordInput.classList.add('error');
        }

        if (mobileInput.value.trim() === '') {
            errors.push('Please enter your mobile number.');
            mobileInput.classList.add('error');
        } else if (mobileInput.value.length !== 13) {
            errors.push('Please complete your mobile number (e.g., 0917-123-4567).');
            mobileInput.classList.add('error');
        }

        if (birthdayInput.value === '') {
            errors.push('Please select your birthday.');
            birthdayInput.classList.add('error');
        } else {
            const today = new Date();
            const birthDate = new Date(birthdayInput.value);
            let age = today.getFullYear() - birthDate.getFullYear();
            const m = today.getMonth() - birthDate.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) { age--; }
            if (age < 18) {
                errors.push('You must be at least 18 years old to sign up.');
                birthdayInput.classList.add('error');
            }
        }
        return errors;
    }

    // --- EVENT LISTENERS ---
    passwordInput.addEventListener('input', updatePasswordFeedback);

    mobileInput.addEventListener("input", function(e) {
        let cleanValue = e.target.value.replace(/\D/g, "");
        if (cleanValue.startsWith("09")) {
            if (cleanValue.length > 4) cleanValue = cleanValue.substring(0, 4) + '-' + cleanValue.substring(4);
            if (cleanValue.length > 8) cleanValue = cleanValue.substring(0, 8) + '-' + cleanValue.substring(8);
            e.target.value = cleanValue.substring(0, 13);
        }
    });

    togglePasswordIcon.addEventListener("click", function() {
        const isPassword = passwordInput.type === "password";
        passwordInput.type = isPassword ? "text" : "password";
        this.classList.toggle("fa-eye-slash", isPassword);
        this.classList.toggle("fa-eye", !isPassword);
    });

    nextBtn.addEventListener("click", function (event) {
        event.preventDefault();
        const errorMessages = validateAndGetErrorMessages();
        
        if (errorMessages.length > 0) {
            // Use our new custom modal instead of alert()
            showCustomAlert('Please fix the following issues:', errorMessages);
        } else {
            saveInputValues();
            document.body.classList.add('fade-out');
            setTimeout(() => {
                window.location.href = "signup2.html";
            }, 500);
        }
    });
    
    backBtn.addEventListener("click", function (event) {
        event.preventDefault();
        saveInputValues();
        document.body.classList.add('fade-out');
        setTimeout(() => {
            window.location.href = "signup.html";
        }, 500);
    });

    signInBtn.addEventListener("click", function(event) {
        event.preventDefault();
        document.body.classList.add('fade-out');
        setTimeout(() => {
            window.location.href = "signin.html";
        }, 300);
    });
    
    [emailInput, passwordInput, mobileInput, birthdayInput].forEach(input => {
        if(input) input.addEventListener('input', saveInputValues);
    });

    // --- INITIALIZATION ---
    loadInputValues();
});