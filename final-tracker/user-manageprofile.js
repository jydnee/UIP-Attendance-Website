document.addEventListener('DOMContentLoaded', function() {
    
    // ================================================= //
    //               STATE & INITIALIZATION              //
    // ================================================= //
    
    const modal = document.getElementById('editModal');
    const form = document.getElementById('editProfileForm');
    let originalProfileData = {}; 

    const profilePictureInput = document.getElementById('profilePictureInput');
    const profilePicturePreview = document.getElementById('profilePicturePreview');
    let newProfilePictureFile = null; 

    const shiftSchedules = {
        '08:00': '17:00', // 8 AM -> 5 PM
        '09:00': '18:00', // 9 AM -> 6 PM
        '15:00': '00:00'  // 3 PM -> 12 AM (Midnight)
    };

    // ================================================= //
    //               API & DATA HANDLING                 //
    // ================================================= //

    async function loadProfileData() {
        try {
            const response = await fetch('api_get_profile.php'); 
            if (!response.ok) {
                const errorResult = await response.json().catch(() => null);
                throw new Error(errorResult?.message || `HTTP error! status: ${response.status}`);
            }
            const result = await response.json();
            if (result.success) {
                originalProfileData = result.data;
                updateProfileUI(originalProfileData);
                populateHeaderProfile(originalProfileData); 
            } else {
                showNotification(result.message, 'error');
            }
        } catch (error) {
            console.error("Error loading profile:", error);
            showNotification(`Could not load profile data. ${error.message}`, 'error');
        }
    }

    // --- MODIFICATION START: This function is updated to be more robust ---
    async function handleProfileSave(event) {
        event.preventDefault();
        
        const formData = new FormData(form);
        
        if (newProfilePictureFile) {
            formData.append('picture', newProfilePictureFile);
        }

        const updatedData = Object.fromEntries(formData.entries());

        if (!validateProfileData(updatedData)) {
            showNotification('Please correct the errors before saving.', 'error');
            return;
        }
        
        const startShift = formData.get('startShift');
        const endShift24Hour = shiftSchedules[startShift] || '';
        formData.set('endShift', endShift24Hour);

        const saveButton = form.querySelector('button[type="submit"]');
        saveButton.textContent = 'Saving...';
        saveButton.disabled = true;

        try {
            const response = await fetch('api_update_profile.php', {
                method: 'POST',
                body: formData
            });

            // Try to parse the JSON response regardless of the status
            const result = await response.json();

            // Check if the HTTP response itself was successful AND if the server reports success
            if (response.ok && result.success) {
                closeEditModal();
                showSuccessModal(); 
                await loadProfileData(); 
                newProfilePictureFile = null;
            } else {
                // Throw an error with the specific message from the server
                throw new Error(result.message || 'An unknown error occurred.');
            }
        } catch (error) {
            // This will now display the detailed error from the PHP script
            console.error("Error saving profile:", error);
            showNotification(error.message, 'error');
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = 'Save Changes';
        }
    }
    // --- MODIFICATION END ---


    // ================================================= //
    //                 UI MANIPULATION                   //
    // ================================================= //
    
    function updateProfileUI(data) {
        const fullName = data.full_name || 'N/A';
        
        // Add a timestamp to the image URL to prevent browser caching issues
        const imageUrl = data.picture_path ? `${data.picture_path}?t=${new Date().getTime()}` : 'default-avatar.png';
        document.getElementById('profilePicturePreview').src = imageUrl;
        
        document.getElementById('profileName').textContent = fullName;
        document.getElementById('profileId').textContent = `User ID: ${data.id || 'N/A'}(${data.application_id || 'N/A'})`;
        document.getElementById('requiredHours').textContent = `${data.required_hours || 0} Hrs`;
        document.getElementById('detailName').textContent = fullName;
        document.getElementById('birthdate').textContent = convertDateToDisplayFormat(data.birthday);
        document.getElementById('email').textContent = data.email || 'N/A';
        document.getElementById('mobileNo').textContent = data.mobile_no || 'N/A';
        document.getElementById('university').textContent = data.university || 'N/A';
        document.getElementById('address').textContent = data.full_address || 'N/A';
        document.getElementById('detailSkills').textContent = data.skills || 'N/A';
        document.getElementById('gdriveLink').href = data.gdrive_link || '#';

        updateFieldWithPendingStatus('company', data.company, data.pending_company);
        updateFieldWithPendingStatus('startDate', data.start_date, data.pending_start_date, convertDateToDisplayFormat);
        updateFieldWithPendingStatus('endDate', data.end_date, data.pending_end_date, convertDateToDisplayFormat);
        updateFieldWithPendingStatus('startShift', data.start_shift, data.pending_start_shift, formatTime);
        updateFieldWithPendingStatus('endShift', data.end_shift, data.pending_end_shift, formatTime);
        updateFieldWithPendingStatus('dutySchedule', data.duty_schedule, data.pending_duty_schedule);

        const viewResumeBtn = document.getElementById('viewResumeBtn');
        const noResumeText = document.getElementById('noResumeText');
        if (data.resume_path) { viewResumeBtn.href = data.resume_path; viewResumeBtn.style.display = 'inline'; noResumeText.style.display = 'none'; } 
        else { viewResumeBtn.style.display = 'none'; noResumeText.style.display = 'inline'; }

        document.getElementById('exportUserId').textContent = `${data.id || 'N/A'}(${data.application_id || 'N/A'})`;
        document.getElementById('exportName').textContent = fullName;
        document.getElementById('exportAddress').textContent = data.full_address || 'N/A';
        document.getElementById('exportSkills').textContent = data.skills || 'N/A';
        document.getElementById('exportEmail').textContent = data.email || 'N/A';
        document.getElementById('exportPhone').textContent = data.mobile_no || 'N/A';
        document.getElementById('exportCompany').textContent = data.company || 'N/A';
        document.getElementById('exportResume').textContent = data.resume_path ? data.resume_path.split('/').pop() : 'Not Available';
    }
    
    function populateEditForm() {
        const data = originalProfileData;
        form.elements.profileName.value = data.full_name || '';
        form.elements.birthdate.value = data.birthday || '';
        form.elements.email.value = data.email || '';
        form.elements.mobileNo.value = data.mobile_no || '';
        form.elements.university.value = data.university || '';
        form.elements.address.value = data.full_address || '';
        form.elements.skills.value = data.skills || '';
        form.elements.gdriveLink.value = data.gdrive_link || '';
       form.elements.company.value = data.pending_company || data.company || '';
    form.elements.dutySchedule.value = data.pending_duty_schedule || data.duty_schedule || '';
    form.elements.startDate.value = data.pending_start_date || data.start_date || '';
    form.elements.endDate.value = data.pending_end_date || data.end_date || '';

    // The start shift needs the same logic
    const startShiftValue = data.pending_start_shift || data.start_shift;
    form.elements.startShift.value = startShiftValue ? startShiftValue.substring(0, 5) : '';
    // --- highlight-end ---
    
    // --- The rest of the function remains the same ---
    updateEndShift();

         const currentFileEl = document.getElementById('currentFileName');
    if (data.resume_path) { 
        currentFileEl.textContent = `Current file: ${data.resume_path.split('/').pop()}`; 
    } else { 
        currentFileEl.textContent = 'No resume currently uploaded.'; 
    }
    form.elements.resumeFile.value = '';
    clearFormErrors();
}
    
    function populateHeaderProfile(data) {
        const fullName = data.full_name || 'User Name';
        document.getElementById('userName').textContent = fullName;
        document.getElementById('userRole').textContent = data.role || 'Intern';
        const userAvatarDiv = document.getElementById('userAvatar');
        
        // Add a timestamp to the image URL to prevent browser caching issues
        if (data.picture_path) {
            const imageUrl = `${data.picture_path}?t=${new Date().getTime()}`;
            userAvatarDiv.innerHTML = `<img src="${imageUrl}" alt="Profile">`;
        } else {
            const nameParts = fullName.split(' ');
            const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : (fullName[0] || 'U');
            userAvatarDiv.textContent = initials.toUpperCase();
        }
    }

    function openEditModal() { modal.style.display = 'block'; populateEditForm(); }
    function closeEditModal() { modal.style.display = 'none'; }
    
    function updateEndShift() {
        const startShiftSelect = document.getElementById('editStartShift');
        const endShiftInput = document.getElementById('editEndShift');
        const militaryStartTime = startShiftSelect.value;
        const militaryEndTime = shiftSchedules[militaryStartTime] || '';
        endShiftInput.value = formatTime(militaryEndTime);
    }
    
    function showSuccessModal() {
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'success-modal-overlay';
        modalOverlay.innerHTML = `
            <div class="success-modal-box">
                <div class="success-modal-icon">&#10004;</div>
                <h2>Successfully Updated</h2>
                <p>Your profile information has been saved.</p>
                <button class="success-modal-btn">OK</button>
            </div>
        `;
        document.body.appendChild(modalOverlay);

        const close = () => document.body.removeChild(modalOverlay);
        modalOverlay.querySelector('.success-modal-btn').addEventListener('click', close);
        modalOverlay.addEventListener('click', (e) => { if (e.target === modalOverlay) close(); });
    }

    // ================================================= //
    //                VALIDATION & HELPERS               //
    // ================================================= //

    function validateProfileData(data) {
        clearFormErrors();
        let isValid = true;
        const requiredFields = ['profileName', 'birthdate', 'email', 'mobileNo', 'university', 'address', 'company', 'dutySchedule', 'startDate', 'endDate', 'startShift'];
        requiredFields.forEach(field => {
            if (!data[field] || String(data[field]).trim() === "") {
                showError(field, 'This field is required.');
                isValid = false;
            }
        });
        if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            showError('email', 'Please enter a valid email address.');
            isValid = false;
        }
        if (data.mobileNo) {
            const cleanedMobileNo = String(data.mobileNo).replace(/\D/g, ''); 
            if (!/^09\d{9}$/.test(cleanedMobileNo)) {
                showError('mobileNo', 'Must be a valid 11-digit number starting with 09.');
                isValid = false;
            }
        }
        return isValid;
    }

    function showError(fieldId, message) {
        const field = form.elements[fieldId];
        if (field) {
            field.classList.add('error');
            const errorElement = field.closest('.edit-field').querySelector('.error-message');
            if (errorElement) errorElement.textContent = message;
        }
    }

    function clearFormErrors() {
        form.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
        form.querySelectorAll('.error-message').forEach(el => el.textContent = '');
    }
    
    function updateFieldWithPendingStatus(fieldId, currentValue, pendingValue, formatter = val => val) {
        const valueElem = document.getElementById(fieldId);
        const pendingElem = document.getElementById(`${fieldId}Pending`);
        if (!valueElem || !pendingElem) return;
        if (pendingValue && pendingValue !== currentValue) {
            valueElem.textContent = formatter(currentValue) || '...';
            pendingElem.textContent = `(Pending: ${formatter(pendingValue)})`;
        } else {
            valueElem.textContent = formatter(currentValue) || '...';
            pendingElem.textContent = '';
        }
    }
    
    function convertDateToDisplayFormat(inputDate) {
        if (!inputDate) return null;
        const date = new Date(inputDate);
        return new Date(date.getTime() + date.getTimezoneOffset() * 60000).toLocaleString('en-US', { month: 'long', day: '2-digit', year: 'numeric' });
    }

    function formatTime(timeString) {
        if (!timeString) return null;
        const [hours, minutes] = timeString.split(':');
        let hour = parseInt(hours, 10);
        if (hour === 0) return `12:${minutes} AM`; 
        const ampm = hour >= 12 ? 'PM' : 'AM';
        if (hour > 12) hour = hour - 12;
        return `${String(hour).padStart(2, '0')}:${minutes} ${ampm}`;
    }

    function showNotification(message, type = 'error') { // Default to error
        const existing = document.querySelector('.notification');
        if (existing) existing.remove();
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `<span>${message}</span><button style="background:none;border:none;color:white;font-size:20px;cursor:pointer;margin-left:15px;" onclick="this.parentElement.remove()">&times;</button>`;
        document.body.appendChild(notification);
        setTimeout(() => { if (notification.parentElement) notification.remove(); }, 6000); // Longer timeout for errors
    }

    function exportTableToCSV(filename) { /* Implementation unchanged */ }

    // ================================================= //
    //               EVENT LISTENERS SETUP               //
    // ================================================= //

    document.getElementById('editBtn').addEventListener('click', openEditModal);
    document.getElementById('closeModalBtn').addEventListener('click', closeEditModal);
    document.getElementById('cancelBtn').addEventListener('click', closeEditModal);
    document.getElementById('editStartShift').addEventListener('change', updateEndShift);
    form.addEventListener('submit', handleProfileSave);
    window.addEventListener('click', (event) => { if (event.target === modal) closeEditModal(); });
    
    profilePictureInput.addEventListener('change', function(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const imageUrl = e.target.result;
                profilePicturePreview.src = imageUrl;
                document.getElementById('userAvatar').innerHTML = `<img src="${imageUrl}" alt="Profile">`;
            };
            reader.readAsDataURL(file);
            newProfilePictureFile = file;
        }
    });
    
    document.getElementById('exportProfileBtn').addEventListener('click', function() {
        const userName = document.getElementById('exportName').textContent.replace(/ /g, '_');
        exportTableToCSV(`Profile_${userName}.csv`);
    });

    const userProfileBtn = document.getElementById('profileBtn');
    const userDropdownMenu = document.getElementById('userDropdown');
    userProfileBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        userDropdownMenu.classList.toggle('show');
    });
    document.addEventListener('click', () => {
        if (userDropdownMenu.classList.contains('show')) {
            userDropdownMenu.classList.remove('show');
        }
    });

    const logoutBtn = document.getElementById('logoutBtn');
    logoutBtn.href = "api_logout.php"; 
    
    // --- INITIALIZE PAGE ---
    loadProfileData();
    const currentPage = window.location.pathname.split("/").pop();
    document.querySelectorAll('.sidebar-links a').forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });
});