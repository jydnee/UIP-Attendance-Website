// Wait for the DOM to be fully loaded
document.addEventListener("DOMContentLoaded", function() {

    // --- ELEMENT SELECTION ---
    const form = document.getElementById("applicationForm");
    const nextBtn = document.getElementById("nextBtn");
    const signInBtn = document.querySelector(".sign-in-btn");

    const appIdInput = form.querySelector('input[placeholder="Enter your Application ID"]');
    const firstNameInput = form.querySelector('input[placeholder="Enter your First Name"]');
    const middleInitialInput = form.querySelector('input[placeholder="Enter your Middle Initial"]');
    const lastNameInput = form.querySelector('input[placeholder="Enter your Last Name"]');
     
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
        const formData = {
            appId: appIdInput.value,
            firstName: firstNameInput.value,
            middleInitial: middleInitialInput.value,
            lastName: lastNameInput.value
        };
        localStorage.setItem('signupStep1Data', JSON.stringify(formData));
    }

    function loadInputValues() {
        const savedData = localStorage.getItem('signupStep1Data');
        if (savedData) {
            const formData = JSON.parse(savedData);
            appIdInput.value = formData.appId || '';
            firstNameInput.value = formData.firstName || '';
            middleInitialInput.value = formData.middleInitial || '';
            lastNameInput.value = formData.lastName || '';
        }
    }

    // --- VALIDATION LOGIC ---
    function validateAndGetErrorMessages() {
        const errors = [];
        
        // Clear all previous error highlights
        [appIdInput, firstNameInput, lastNameInput, middleInitialInput].forEach(input => {
            input.classList.remove('error');
        });

        // Application ID Validation
        if (appIdInput.value.trim() === '') {
            errors.push('Please enter your Application ID.');
            appIdInput.classList.add('error');
        } else if (!/^\d{1,6}$/.test(appIdInput.value)) {
            errors.push('Application ID must be 1 to 6 numbers only.');
            appIdInput.classList.add('error');
        }

        // First Name Validation
        if (firstNameInput.value.trim() === '') {
            errors.push('Please enter your First Name.');
            firstNameInput.classList.add('error');
        } else if (!/^[a-zA-Z\s'-]+$/.test(firstNameInput.value)) {
            errors.push('First Name contains invalid characters.');
            firstNameInput.classList.add('error');
        }

        // Last Name Validation
        if (lastNameInput.value.trim() === '') {
            errors.push('Please enter your Last Name.');
            lastNameInput.classList.add('error');
        } else if (!/^[a-zA-Z\s'-]+$/.test(lastNameInput.value)) {
            errors.push('Last Name contains invalid characters.');
            lastNameInput.classList.add('error');
        }
        
        // Middle Initial Validation (Optional field)
        if (middleInitialInput.value && !/^[a-zA-Z]{1,2}$/.test(middleInitialInput.value)) {
            errors.push('Middle Initial must be 1 or 2 letters only.');
            middleInitialInput.classList.add('error');
        }

        return errors;
    }

    // --- EVENT LISTENERS ---
    nextBtn.addEventListener("click", (event) => {
        event.preventDefault();
        
        const errorMessages = validateAndGetErrorMessages();
        
        if (errorMessages.length > 0) {
            // Use our new custom modal instead of alert()
            showCustomAlert('Please fix the following issues:', errorMessages);
        } else {
            saveInputValues(); 

            document.body.classList.add('fade-out'); 

            setTimeout(() => { 
                window.location.href = "signup1.html"; 
            }, 500);
        }
    });

    signInBtn.addEventListener("click", (e) => {
        e.preventDefault();
        document.body.classList.add('fade-out');
        setTimeout(() => {
            window.location.href = "signin.html";
        }, 300);
    });

        // Add fade-in effect when the page loads
    window.addEventListener('load', () => {
        document.body.classList.add('fade-in-on-load');
    });

    // Add listeners to save data as the user types
    const allInputs = [appIdInput, firstNameInput, middleInitialInput, lastNameInput];
    allInputs.forEach(input => {
        input.addEventListener('input', () => {
            // Auto-format Application ID
            if (input.placeholder === "Enter your Application ID") {
                input.value = input.value.replace(/\D/g, '');
            }
            saveInputValues();
        });
    });

    // --- INITIALIZATION ---
    loadInputValues();
    console.log("Signup page script initialized for alert-based validation.");

});