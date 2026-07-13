   // ===================================================================
        // === HIGHLIGHT: THIS IS THE COMPLETE AND CORRECTED SCRIPT ===
        // ===================================================================
        document.addEventListener('DOMContentLoaded', () => {

            // --- Get all the necessary HTML elements ---
            const loginForm = document.getElementById('loginForm');
            const signUpBtn = document.querySelector('.sign-up-btn');
            const checkStatusBtn = document.querySelector('.check-status-btn');
            const statusPopup = document.getElementById('statusPopup');
            const closePopupBtn = document.getElementById('closePopup');
            const submitStatusBtn = document.getElementById('submitStatus');
            const statusEmailInput = document.getElementById('statusEmail');
            const statusResultDiv = document.getElementById('statusResult');

            // --- MAIN LOGIN LOGIC ---
            if (loginForm) {
                loginForm.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const email = document.getElementById('email').value;
                    const password = document.getElementById('password').value;
                    const errorMessageElem = document.getElementById('errorMessage');

                    errorMessageElem.textContent = '';
                    errorMessageElem.style.display = 'none';

                    try {
                        const response = await fetch('api_login.php', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ email, password })
                        });

                        const data = await response.json();

                        if (response.ok) {
                            localStorage.setItem('loggedInUser', JSON.stringify(data.user));
                            if (data.user.role === 'admin' || data.user.role === 'staff') {
                                window.location.href = 'admin-dashboard.html';
                            } else {
                                window.location.href = 'user-dashboard.html';
                            }
                        } else {
                            errorMessageElem.textContent = data.message || 'Login failed.';
                            errorMessageElem.style.display = 'block';
                        }
                    } catch (error) {
                        console.error('Login error:', error);
                        errorMessageElem.textContent = 'An error occurred. Please try again.';
                        errorMessageElem.style.display = 'block';
                    }
                });
            }

            // --- UI EVENT LISTENERS ---
            if (signUpBtn) {
                signUpBtn.addEventListener('click', () => { window.location.href = 'signup.html'; });
            }

            // --- LOGIC FOR THE STATUS CHECK POPUP ---
            if (checkStatusBtn) {
                checkStatusBtn.addEventListener('click', () => {
                    if (statusPopup) {
                        statusPopup.style.display = 'flex';
                        statusEmailInput.value = '';
                        statusResultDiv.innerHTML = '';
                        statusResultDiv.className = 'status-result-message'; 
                    }
                });
            }

            function closeStatusPopup() {
                if (statusPopup) { statusPopup.style.display = 'none'; }
            }

            if (closePopupBtn) {
                closePopupBtn.addEventListener('click', closeStatusPopup);
            }
            
            window.addEventListener('click', (e) => {
                if (e.target === statusPopup) { closeStatusPopup(); }
            });

            if (submitStatusBtn) {
            submitStatusBtn.addEventListener('click', async () => {
                const email = statusEmailInput.value.trim();
                const statusResultDiv = document.getElementById('statusResult');
                
                statusResultDiv.innerHTML = ''; // Clear previous message
                statusResultDiv.className = 'status-result-message'; // Reset color

                // Step 1: Validate email format before sending to server
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(email)) {
                    statusResultDiv.textContent = 'Please enter a valid email address.';
                    statusResultDiv.classList.add('error');
                    return;
                }

                submitStatusBtn.textContent = "Checking...";
                submitStatusBtn.disabled = true;

                try {
                    // Step 2: Call api_check_email.php first to see if the email exists
                    const emailCheckResponse = await fetch('api_check_email.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: email })
                    });

                    const emailData = await emailCheckResponse.json();

                    // If the email does NOT exist, show an error and stop.
                    if (!emailData.exists) {
                        statusResultDiv.textContent = 'This email is not registered in our system.';
                        statusResultDiv.classList.add('error');
                        return; // Stop the function here
                    }

                    // Step 3: If email exists, proceed to check its status
                    const statusResponse = await fetch('api_check_status.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: email })
                    });
                    const statusData = await statusResponse.json();
                    
                    statusResultDiv.textContent = statusData.message;
                    
                    // Apply color based on the status received
                   const status = (statusData.status || 'error').toLowerCase();

                    // --- CONDITION ADJUSTED HERE ---
                    if (status === 'approved' || status === 'ongoing' || status === 'offboarded') {
                        // 'offboarded' is a success state, so its color will also be green
                        statusResultDiv.classList.add('success');
                    } else if (status === 'pending') {
                        statusResultDiv.classList.add('pending');
                    } else { 
                        // 'terminated' and 'denied' will be caught here, so their color will be red
                        statusResultDiv.classList.add('error');
                    }

                } catch (error) {
                    statusResultDiv.textContent = 'An error occurred. Please try again.';
                    statusResultDiv.classList.add('error');
                    console.error("Status Check Error:", error);
                } finally {
                    // This block will run whether there was an error or not
                    submitStatusBtn.textContent = "Check Status";
                    submitStatusBtn.disabled = false;
                }
            });
        }
        });