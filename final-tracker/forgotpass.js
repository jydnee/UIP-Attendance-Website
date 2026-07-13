document.addEventListener('DOMContentLoaded', () => {

    // --- ELEMENT SELECTION ---
    const emailForm = document.getElementById('emailForm');
    const codeForm = document.getElementById('codeForm');
    const passwordForm = document.getElementById('passwordForm');
    const emailInput = document.getElementById('email');
    const verificationCodeInput = document.getElementById('verificationCode');
    const newPasswordInput = document.getElementById('newPassword');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const sendCodeBtn = document.getElementById('sendCodeBtn');
    const verifyCodeBtn = document.getElementById('verifyCodeBtn');
    const resendCodeBtn = document.getElementById('resendCodeBtn');
    const resetPasswordBtn = document.getElementById('resetPasswordBtn');
    const successMessage = document.getElementById('successMessage');
    const errorMessage = document.getElementById('errorMessage');
    const mainDescription = document.getElementById('mainDescription');

    // --- STATE VARIABLES ---
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/; // More generic email regex
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@#$%&*])[A-Za-z\d@#$%&*]{8,12}$/;
    let userEmail = ''; // Used to store the email for resend and display purposes
    let resendTimer = 0;
    let timerInterval;

    // --- UI FUNCTIONS ---
function showStep(step) {
    emailForm.classList.remove('active');
    emailForm.classList.add('hidden');

    codeForm.classList.remove('active');
    codeForm.classList.add('hidden');

    passwordForm.classList.remove('active');
    passwordForm.classList.add('hidden');
    
    switch(step) {
        case 1: 
            emailForm.classList.add('active');
            emailForm.classList.remove('hidden'); 
            mainDescription.textContent = "Enter your email address and we'll send you a verification code to reset your password."; 
            break;
        case 2: 
            codeForm.classList.add('active');
            codeForm.classList.remove('hidden'); 
            mainDescription.textContent = `A verification code has been sent to ${userEmail}.`; 
            break;
        case 3: 
            passwordForm.classList.add('active');
            passwordForm.classList.remove('hidden'); 
            mainDescription.textContent = "Create your new password."; 
            break;
    }
    
    successMessage.style.display = 'none';
    errorMessage.style.display = 'none';
}

    function showErrorMessage(message) {
        errorMessage.textContent = message;
        errorMessage.style.display = 'block';
        successMessage.style.display = 'none';
    }

    function showSuccessMessage(message) {
        successMessage.textContent = message;
        successMessage.style.display = 'block';
        errorMessage.style.display = 'none';
    }
    
    function startResendCountdown() {
        resendTimer = 60;
        resendCodeBtn.disabled = true;
        timerInterval = setInterval(() => {
            resendTimer--;
            resendCodeBtn.textContent = `Resend Code (${resendTimer}s)`;
            if (resendTimer <= 0) {
                clearInterval(timerInterval);
                resendCodeBtn.disabled = false;
                resendCodeBtn.textContent = 'Resend Code';
            }
        }, 1000);
    }

    // --- EVENT LISTENERS (Using PHP Backend) ---
    
    // Step 1: Handle email form submission (Send Code)
    emailForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = emailInput.value.trim();
        if (!emailRegex.test(email)) {
            showErrorMessage('Please enter a valid email address.');
            return;
        }

        sendCodeBtn.textContent = 'Sending...';
        sendCodeBtn.disabled = true;

        try {
            // Call our new PHP script to handle sending the code
            const response = await fetch('api_send_code.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email })
            });

            const result = await response.json();
            if (!result.success) {
                throw new Error(result.message);
            }
            
            userEmail = email; // Save the email for display purposes
            showSuccessMessage(result.message);
            showStep(2);
            startResendCountdown();

        } catch (error) {
            showErrorMessage(error.message);
        } finally {
            sendCodeBtn.textContent = 'Send Verification Code';
            sendCodeBtn.disabled = false;
        }
    });

    // Step 2: Handle code verification
    codeForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const enteredCode = verificationCodeInput.value.trim();
        if (enteredCode.length !== 6) {
            showErrorMessage('Please enter the 6-digit code.');
            return;
        }

        verifyCodeBtn.textContent = 'Verifying...';
        verifyCodeBtn.disabled = true;

        try {
            // Call the PHP script for code verification
            const response = await fetch('api_verify_code.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ verificationCode: enteredCode })
            });

            const result = await response.json();
            if (!result.success) {
                throw new Error(result.message);
            }

            showSuccessMessage(result.message);
            setTimeout(() => showStep(3), 1500); // Wait a moment before showing the next step

        } catch (error) {
            showErrorMessage(error.message);
        } finally {
            verifyCodeBtn.textContent = 'Verify Code';
            verifyCodeBtn.disabled = false;
        }
    });

    // Handle resend code button click
    resendCodeBtn.addEventListener('click', async () => {
        resendCodeBtn.disabled = true; // Disable the button immediately
        try {
            // Simply call the send code script again
            const response = await fetch('api_send_code.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: userEmail }) // Use the previously saved email
            });

            const result = await response.json();
            if (!result.success) { throw new Error(result.message); }

            showSuccessMessage('A new verification code has been sent!');
            startResendCountdown();

        } catch (error) {
            showErrorMessage(error.message);
            // Re-enable the button if an error occurs
            clearInterval(timerInterval);
            resendCodeBtn.disabled = false;
            resendCodeBtn.textContent = 'Resend Code';
        }
    });

    // Step 3: Handle password reset (Final Step)
    passwordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newPassword = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (!passwordRegex.test(newPassword)) {
            showErrorMessage('Password must be 8-12 characters and include uppercase, lowercase, a number, and a special character (@#$%&*)');
            return;
        }
        if (newPassword !== confirmPassword) {
            showErrorMessage('Passwords do not match.');
            return;
        }

        resetPasswordBtn.textContent = "Resetting...";
        resetPasswordBtn.disabled = true;

        try {
            // Pass the final data to PHP for the update
            const response = await fetch('api_update_password.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ newPassword: newPassword }) // No need to send the email here; it's in the session
            });

            const data = await response.json();
            if (!response.ok) { throw new Error(data.message); }

            showSuccessMessage('Password reset successfully! Redirecting...');
            setTimeout(() => { window.location.href = 'signin.html'; }, 2000);

        } catch (error) {
            showErrorMessage(error.message);
            resetPasswordBtn.textContent = "Reset Password";
            resetPasswordBtn.disabled = false;
        }
    });

    // --- Initial State ---
    // Show the first step (email input form) when the page loads.
    showStep(1);
});
