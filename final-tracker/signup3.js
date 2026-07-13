// Add fade-in effect when the page loads.
window.addEventListener('load', () => {
    document.body.classList.add('fade-in-on-load');
});

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    
    // --- ELEMENT SELECTION ---
    const startDateInput = document.getElementById("startDate");
    const endDateInput = document.getElementById("endDate");
    const startShiftSelect = document.getElementById("startShift");
    const endShiftInput = document.getElementById("endShift");
    const nextBtn = document.getElementById("nextBtn");
    const backBtn = document.getElementById("backBtn");
    const signInBtn = document.querySelector(".sign-in-btn"); 
    const shiftMappings = {
    '08:00': { display: '5:00 PM', data: '17:00' },
    '09:00': { display: '6:00 PM', data: '18:00' },
    '15:00': { display: '12:00 AM', data: '00:00' }
    };

    // --- MODAL ---
    const customAlertModal = document.getElementById('customAlertModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessageContainer = document.getElementById('modalMessageContainer');
    const modalOkBtn = document.getElementById('modalOkBtn');

        // --- MODAL HELPER FUNCTIONS ---
    function showCustomAlert(title, messages) {
        modalTitle.textContent = title;
        // Create a <p> tag for each message for better formatting
        modalMessageContainer.innerHTML = messages.map(msg => `<p>${msg}</p>`).join('');
        
        customAlertModal.style.display = 'flex';
        setTimeout(() => {
            customAlertModal.classList.add('show');
        }, 10); // Small delay for the CSS transition
    }

    function hideCustomAlert() {
        customAlertModal.classList.remove('show');
        setTimeout(() => {
            customAlertModal.style.display = 'none';
        }, 300); // Wait for the fade-out animation
    }

    // Add event listener to the modal's OK button
    modalOkBtn.addEventListener('click', hideCustomAlert);

    // --- DATA HANDLING ---
    function saveInputValues() {
        localStorage.setItem('step4_startDate', startDateInput.value);
        localStorage.setItem('step4_endDate', endDateInput.value);
        const selectedStartTime = startShiftSelect.value;
        const endShiftData = shiftMappings[selectedStartTime] ? shiftMappings[selectedStartTime].data : '';
        localStorage.setItem('step4_startShift', selectedStartTime);
        localStorage.setItem('step4_endShift_data', endShiftData); 
    }

    function loadInputValues() {
        startDateInput.value = localStorage.getItem('step4_startDate') || '';
        endDateInput.value = localStorage.getItem('step4_endDate') || '';
        
        const savedStartShift = localStorage.getItem('step4_startShift');
        if (savedStartShift) {
            startShiftSelect.value = savedStartShift;
            updateEndShiftDisplay(savedStartShift); 
        }
        
        updateSelectPlaceholder();
    }

    // --- UI FUNCTIONS ---
    function updateEndShiftDisplay(startTime) {
        const endShiftDisplayValue = shiftMappings[startTime] ? shiftMappings[startTime].display : 'Select End Shift';
        endShiftInput.value = endShiftDisplayValue;
    }

    function updateSelectPlaceholder() {
        if (startShiftSelect.value === "") {
            startShiftSelect.classList.add('placeholder');
        } else {
            startShiftSelect.classList.remove('placeholder');
        }
    }

    // --- VALIDATION LOGIC ---
        function getValidationErrors() {
        const errors = [];
        document.querySelectorAll('.error').forEach(el => el.classList.remove('error'));

        if (!startDateInput.value) {
            errors.push("Please select a start date.");
            startDateInput.classList.add('error');
        }
        if (!endDateInput.value) {
            errors.push("Please select an end date.");
            endDateInput.classList.add('error');
        }
        if (!startShiftSelect.value) {
            errors.push("Please select a start shift.");
            startShiftSelect.classList.add('error');
        }
        if (startDateInput.value && endDateInput.value && new Date(startDateInput.value) >= new Date(endDateInput.value)) {
            errors.push("End date must be after the start date.");
            startDateInput.classList.add('error');
            endDateInput.classList.add('error');
        }

        return errors;
    }

    // --- EVENT LISTENERS with 300ms FADE TRANSITION ---
    
    nextBtn.addEventListener("click", function (event) {
        event.preventDefault();
        const errorMessages = getValidationErrors(); 

        if (errorMessages.length > 0) {
            // Use our new custom modal to show the errors
            showCustomAlert('Please fix the following issues:', errorMessages);
        } else {
            // If there are no errors, proceed as before
            saveInputValues();
            document.body.classList.add('fade-out');
            setTimeout(() => { window.location.href = "signup4.html"; }, 300);
        }
    });

    backBtn.addEventListener("click", function (event) {
        event.preventDefault();
        saveInputValues();
        document.body.classList.add('fade-out');
        setTimeout(() => { window.location.href = "signup2.html"; }, 300);
    });

    if (signInBtn) {
        signInBtn.addEventListener("click", (e) => {
            e.preventDefault();
            document.body.classList.add('fade-out');
            setTimeout(() => { window.location.href = "signin.html"; }, 300);
        });
    }
    // These are the only 'change' event listeners you need.
    startShiftSelect.addEventListener('change', () => {
        updateEndShiftDisplay(startShiftSelect.value);
        updateSelectPlaceholder();
        saveInputValues(); // Save every time the selection changes
    });

    startDateInput.addEventListener('change', saveInputValues);
    endDateInput.addEventListener('change', saveInputValues);
    
    // --- INITIALIZATION ---
    loadInputValues();
});