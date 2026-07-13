window.addEventListener('load', () => {
    document.body.classList.add('fade-in-on-load');
});

document.addEventListener('DOMContentLoaded', function() {
    
    // --- DOM ELEMENTS ---
    const companySelect = document.getElementById('company');
    const skillsInput = document.getElementById('skills');
    const pictureInput = document.getElementById('picture');
    const resumeInput = document.getElementById('resume');
    const pictureFileNameDisplay = document.getElementById('picture-file-name-display');
    const resumeFileNameDisplay = document.getElementById('resume-file-name-display');
    const clearPictureBtn = document.getElementById('clear-picture-btn');
    const clearResumeBtn = document.getElementById('clear-resume-btn');
    const nextBtn = document.getElementById('nextBtn');
    const backBtn = document.getElementById('backBtn');
    const signInBtn = document.querySelector(".sign-in-btn");
    const successPopup = document.getElementById('success-popup');
    const closePopupBtn = document.getElementById('close-popup-btn');
    
    const storageKey = 'signupStep5Data';

    // --- MODAL ---
    const customAlertModal = document.getElementById('customAlertModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessageContainer = document.getElementById('modalMessageContainer');
    const modalOkBtn = document.getElementById('modalOkBtn');

        // --- MODAL HELPER FUNCTIONS ---
    function showCustomAlert(title, messages) {
        modalTitle.textContent = title;
        modalMessageContainer.innerHTML = messages.map(msg => `<p>${msg}</p>`).join('');
        
        customAlertModal.style.display = 'flex';
        setTimeout(() => {
            customAlertModal.classList.add('show');
        }, 10);
    }

    function hideCustomAlert() {
        customAlertModal.classList.remove('show');
        setTimeout(() => {
            customAlertModal.style.display = 'none';
        }, 300);
    }

    // Add event listener to the modal's OK button
    modalOkBtn.addEventListener('click', hideCustomAlert);

    // --- DATA HANDLING ---
    function saveInputValues() {
        let currentData = getStoredData();
        currentData.company = companySelect.value;
        currentData.skills = skillsInput.value;
        localStorage.setItem(storageKey, JSON.stringify(currentData));
    }
    
    function saveFileToStorage(file, type) {
        const reader = new FileReader();
        reader.onload = function(e) {
            let currentData = getStoredData();
            if (type === 'picture') {
                currentData.pictureName = file.name;
                currentData.pictureData = e.target.result;
            } else if (type === 'resume') {
                currentData.resumeName = file.name;
                currentData.resumeData = e.target.result;
            }
            localStorage.setItem(storageKey, JSON.stringify(currentData));
            updateFileInfo(file.name, type);
        };
        reader.readAsDataURL(file);
    }
    
    function loadInputValues() {
        const data = getStoredData();
        if (data.company) companySelect.value = data.company;
        if (data.skills) skillsInput.value = data.skills;
        updateFileInfo(data.pictureName, 'picture');
        updateFileInfo(data.resumeName, 'resume');
        updateCompanyPlaceholder();
    }
    
    function getStoredData() {
        const savedData = localStorage.getItem(storageKey);
        return savedData ? JSON.parse(savedData) : { 
            company: '', 
            skills: '', 
            pictureName: null, 
            pictureData: null, 
            resumeName: null, 
            resumeData: null 
        };
    }
    
    function clearStoredFile(type) {
        let data = getStoredData();
        if (type === 'picture') {
            data.pictureName = null;
            data.pictureData = null;
            pictureInput.value = '';
        } else if (type === 'resume') {
            data.resumeName = null;
            data.resumeData = null;
            resumeInput.value = '';
        }
        localStorage.setItem(storageKey, JSON.stringify(data));
        updateFileInfo(null, type);
    }

    // --- UI UPDATES & POPUP HANDLING ---
    function showSuccessPopup() {
        if (successPopup) successPopup.style.display = 'flex';
    }

    function hideSuccessPopup() {
        if (successPopup) successPopup.style.display = 'none';
    }

    function updateCompanyPlaceholder() {
        companySelect.classList.toggle('placeholder', companySelect.value === "");
    }

    function updateFileInfo(fileName, type) {
        const displayElement = type === 'picture' ? pictureFileNameDisplay : resumeFileNameDisplay;
        const clearBtn = type === 'picture' ? clearPictureBtn : clearResumeBtn;

        if (fileName) {
            displayElement.textContent = `Selected: ${fileName}`;
            clearBtn.style.display = 'inline-block';
        } else {
            displayElement.textContent = '';
            clearBtn.style.display = 'none';
        }
    }

    // --- VALIDATION ---
    function getValidationErrors() {
        const storedData = getStoredData();
        let errorMessages = [];
        
        if (companySelect.value === "") errorMessages.push("Please select a company.");
        if (skillsInput.value.trim() === "") errorMessages.push("Please enter your skills.");
        if (!storedData.pictureData) errorMessages.push("Please upload a 2x2 picture.");
        if (!storedData.resumeData) errorMessages.push("Please upload your resume.");
        
        return errorMessages;
    }

    // --- EVENT LISTENERS ---

    if (nextBtn) {
    nextBtn.addEventListener("click", function(event) {
        event.preventDefault();
        const errorMessages = getValidationErrors(); // Get the list of errors

        if (errorMessages.length > 0) {
            // Use our new custom modal to show the errors
            showCustomAlert('Please fix the following issues:', errorMessages);
        } else {
            // If there are no errors, proceed with the form submission
            const formData = new FormData(); // Create FormData here
            
            // === GATHER ALL DATA FROM LOCALSTORAGE ===
            const step1Data = JSON.parse(localStorage.getItem('signupStep1Data'));
            if (step1Data) {
                formData.append('application_id', step1Data.appId || '');
                formData.append('first_name', step1Data.firstName || '');
                formData.append('middle_initial', step1Data.middleInitial || '');
                formData.append('last_name', step1Data.lastName || '');
            }
            
            // Other steps...
            formData.append('email', localStorage.getItem('email') || '');
            formData.append('password', localStorage.getItem('password') || '');
            formData.append('mobile_no', localStorage.getItem('mobile') || '');
            formData.append('birthday', localStorage.getItem('birthday') || '');
            formData.append('province', localStorage.getItem('province') || '');
            formData.append('city_municipality', localStorage.getItem('city') || '');
            formData.append('barangay', localStorage.getItem('barangay') || '');
            formData.append('street', localStorage.getItem('street') || '');
            formData.append('start_date', localStorage.getItem('step4_startDate') || '');
            formData.append('end_date', localStorage.getItem('step4_endDate') || '');
            formData.append('start_shift', localStorage.getItem('step4_startShift') || '');
            formData.append('end_shift', localStorage.getItem('step4_endShift_data') || '');
            
            const step4Data = JSON.parse(localStorage.getItem('signupStep4Data'));
            if (step4Data) {
                formData.append('duty_schedule', step4Data.dutySchedule || '');
                formData.append('university', step4Data.university || '');
                formData.append('required_hours', step4Data.requiredHours || '');
                formData.append('gdrive_link', step4Data.gdriveLink || '');
            }
            
            // Append current step data
            formData.append('company', companySelect.value);
            formData.append('skills', skillsInput.value);
            if (pictureInput.files[0]) formData.append('picture', pictureInput.files[0]);
            if (resumeInput.files[0]) formData.append('resume', resumeInput.files[0]);

       // Send the complete data to register.php
        fetch('register.php', {
            method: 'POST',
            body: formData
        })
        // This part is updated to handle JSON errors gracefully
        .then(response => {
            // Always try to parse the response as JSON
            return response.json().then(data => {
                // If the server responded with an error status (like 409),
                // reject the promise with the parsed JSON data.
                if (!response.ok) {
                    return Promise.reject(data);
                }
                // If the response was ok, pass the data to the next .then()
                return data;
            });
        })
        // This .then() will now only run for successful (2xx) responses
        .then(data => {
            if (data.success) {
                showSuccessPopup();
                // Clear all stored data
                Object.keys(localStorage).forEach(key => {
                if (key.startsWith('signup') || key.startsWith('step4') || ['email', 'password', 'mobile', 'birthday', 'province', 'city', 'barangay', 'street'].includes(key)) {
                    localStorage.removeItem(key);
                }
                });
            } else {
                // This is a fallback for "soft" errors where success is false but status is 200
                showCustomAlert('Submission Error', [data.message]);
            }
        })
        // This .catch() now receives the parsed JSON object on error
        .catch(errorData => {
            console.error('Error:', errorData);
            // Use the clean message from the JSON, or a default message
            const message = errorData.message || 'An unexpected server error occurred. Please try again.';
            showCustomAlert('Submission Failed', [message]);
        });
        }
    });
    }

    function navigateWithFade(url) {
        document.body.classList.add('fade-out');
        setTimeout(() => { window.location.href = url; }, 300);
    }

    if (backBtn) {
        backBtn.addEventListener("click", (e) => {
            e.preventDefault();
            navigateWithFade("signup4.html");
        });
    }

    if (signInBtn) {
        signInBtn.addEventListener("click", (e) => {
            e.preventDefault();
            navigateWithFade("signin.html");
        });
    }

    if (closePopupBtn) {
        closePopupBtn.addEventListener("click", () => {
            hideSuccessPopup();
            navigateWithFade('signin.html');
        });
    }

    companySelect.addEventListener('change', () => {
        updateCompanyPlaceholder();
        saveInputValues();
    });

    skillsInput.addEventListener('input', saveInputValues);

    pictureInput.addEventListener('change', () => {
        const file = pictureInput.files[0];
        if (file) {
            const allowedTypes = ['image/jpeg', 'image/png'];
            if (allowedTypes.includes(file.type)) {
                saveFileToStorage(file, 'picture');
            } else {
                alert('Invalid file type. Please upload a PNG or JPG image.');
                clearStoredFile('picture');
            }
        }
    });

    // =================================================================
    // IMPORTANT FOR RESUME UPLOAD
    // =================================================================
    resumeInput.addEventListener('change', () => {
        const file = resumeInput.files[0]; 
        if (file) {
            const isPdfType = file.type === 'application/pdf';
            const isPdfExtension = file.name.toLowerCase().endsWith('.pdf');

            if (isPdfType || isPdfExtension) {
                saveFileToStorage(file, 'resume');
            } else {
                alert('Invalid file type. Please upload a PDF file.');
                clearStoredFile('resume');
            }
        }
    });

    clearPictureBtn.addEventListener('click', () => clearStoredFile('picture'));
    clearResumeBtn.addEventListener('click', () => clearStoredFile('resume'));

    // --- INITIALIZATION ---
    loadInputValues();
});