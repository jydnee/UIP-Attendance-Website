document.addEventListener('DOMContentLoaded', () => {
    // --- 1. DEFINE ALL VARIABLES & PROTECT PAGE ---
    const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));
    if (!loggedInUser) {
        alert('You are not logged in. Redirecting to login page.');
        window.location.href = 'signin.html';
        return;
    }
    const timeInBtn = document.querySelector('.time-in-btn');
    let currentUserStatus = {};

    // --- 2. DEFINE ALL FUNCTIONS ---
    function personalizePage() {
        document.getElementById('greetingHeader').textContent = `Hello ${loggedInUser.full_name},`;
        document.getElementById('userName').textContent = loggedInUser.full_name;
        document.getElementById('userRole').textContent = loggedInUser.role;
        populateHeaderProfile();
    }

    async function loadUserStats() {
    try {
        const response = await fetch('api_get_user_stats.php');
        if (!response.ok) throw new Error('Server responded with an error.');
        
        const result = await response.json();
        if (result.success && result.data) {
            const stats = result.data;

            document.getElementById('greetingHeader').textContent = `Hello ${stats.fullName},`;
            document.getElementById('userName').textContent = stats.fullName;
            document.getElementById('userRole').textContent = stats.role;
             const userAvatarDiv = document.querySelector('.user-profile .user-avatar');
            if (userAvatarDiv) {
                if (stats.picturePath && stats.picturePath.trim() !== '') {
                    // Use the new picture path
                    userAvatarDiv.innerHTML = `<img src="${stats.picturePath}" alt="Profile">`;
                } else {
                    // Create initials from the new full name
                    const nameParts = stats.fullName.split(' ');
                    const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : stats.fullName[0];
                    userAvatarDiv.textContent = initials.toUpperCase();
                }
            }
            document.getElementById('deductedHours').textContent = parseInt(stats.deductedHours || 0);
            document.getElementById('requiredHours').textContent = parseInt(stats.requiredHours || 0);
            document.getElementById('renderedHours').textContent = parseInt(stats.renderedHours || 0);
            document.getElementById('remainingHours').textContent = parseInt(stats.remainingHours || 0);
            document.getElementById('penaltyHours').textContent = parseInt(stats.penaltyHours || 0);
            updateProgressChart(stats.renderedHours, stats.requiredHours);
            
            // passing the entire stats object
            updateOffboardingCard(stats); 
        } else {
            throw new Error(result.message || 'API returned success:false');
        }
    } catch (error) {
        console.error("Could not load user stats:", error);
    }
}

    async function fetchUserStatus() {
        try {
            const response = await fetch(`api_get_status.php?t=${new Date().getTime()}`);
            if (!response.ok) throw new Error('Could not fetch status.');
            currentUserStatus = await response.json();
            updateDashboardButton(); 
        } catch (error) {
            console.error("Could not fetch user status:", error);
            if(timeInBtn) {
                timeInBtn.textContent = "Error";
                timeInBtn.disabled = true;
            }
        }
    }
    
function updateDashboardButton() {
    if (!timeInBtn) return; 

    const now = new Date();
    const dayOfWeek = now.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
        timeInBtn.textContent = 'WEEKEND';
        timeInBtn.disabled = true;
        timeInBtn.style.background = '#6c757d';
        return; 
    }

    if (!currentUserStatus.status || currentUserStatus.status === 'no_shift_set') {
        timeInBtn.textContent = 'NO SHIFT';
        timeInBtn.disabled = true;
        timeInBtn.style.background = '#6c757d';
        return;
    }

    switch (currentUserStatus.status) {
        case 'can_time_in':
            const todayStr = now.toLocaleDateString('en-CA');
            const shiftStart = new Date(`${todayStr} ${currentUserStatus.shift_start}`);
            const timeInAllowedStart = new Date(shiftStart.getTime() - 15 * 60000);
            const absentCutoff = new Date(shiftStart.getTime() + 121 * 60000);
            
            timeInBtn.textContent = 'TIME IN';
            timeInBtn.disabled = !(now >= timeInAllowedStart && now < absentCutoff);
            timeInBtn.style.background = timeInBtn.disabled ? '#6c757d' : '#021D44';
            break;

        case 'can_time_out':
             timeInBtn.textContent = 'TIME OUT';
            
            // The JavaScript now trusts the server completely. It just parses and uses the data.
            const timeOutAllowedStart = new Date(currentUserStatus.timeOutAllowedStart);
            const timeOutGracePeriodEnd = new Date(currentUserStatus.timeOutGracePeriodEnd);
            
            const isTimeOutWindow = now >= timeOutAllowedStart && now <= timeOutGracePeriodEnd;
            
            timeInBtn.disabled = !isTimeOutWindow;
            timeInBtn.style.background = timeInBtn.disabled ? '#6c757d' : '#dc3545';
            break;

        case 'absent':
            timeInBtn.textContent = 'ABSENT';
            timeInBtn.disabled = true;
            timeInBtn.style.background = '#6c757d'; 
            break;

        case 'timed_out':
            timeInBtn.textContent = 'COMPLETED';
            timeInBtn.disabled = true;
            timeInBtn.style.background = '#6c757d'; 
            break;

        default:
            timeInBtn.textContent = 'OFF HOURS';
            timeInBtn.disabled = true;
            timeInBtn.style.background = '#6c757d';
            break;
    }
}
    async function handleTimeToggle() {
        if (!timeInBtn || timeInBtn.disabled) return;
        
        let apiEndpoint = '';
        let body = {};
        
        if (currentUserStatus.status === 'can_time_in') {
            apiEndpoint = 'api_time_in.php';
        } else if (currentUserStatus.status === 'can_time_out') {
            apiEndpoint = 'api_time_out.php';
            body.attendanceId = currentUserStatus.attendanceId;
        } else {
            return;
        }
        
        timeInBtn.disabled = true;
        timeInBtn.textContent = 'Processing...';

        try {
                const response = await fetch(apiEndpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.message || 'An error occurred.');
                
                // USE THE MODAL INSTEAD OF alert()
                showCustomAlert(result.message, 'success');
                
                await fetchUserStatus(); 
                await loadUserStats();   

            } catch (error) {
                // USE THE MODAL FOR ERRORS AS WELL
                showCustomAlert(error.message, 'error');
                updateDashboardButton(); 
            }
        }

    function showCustomAlert(message, type = 'error') {
    const modal = document.getElementById('customAlert');
    const titleElem = document.getElementById('modalTitle');
    const messageElem = document.getElementById('modalMessage');
    const iconElem = document.getElementById('modalIcon');
    const contentElem = modal.querySelector('.modal-content');

    // Remove 'Error: ' prefix if present
    messageElem.textContent = message.replace('Error: ', '');
    
    // Reset classes
    contentElem.classList.remove('success', 'error');

    if (type === 'success') {
        titleElem.textContent = 'Success';
        iconElem.textContent = 'check_circle';
        contentElem.classList.add('success');
    } else {
        titleElem.textContent = 'Alert';
        iconElem.textContent = 'warning';
        contentElem.classList.add('error');
    }

    // Show modal with animation
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('show'), 10);
}

    function updateProgressChart(rendered, required) {
        const renderedElem = document.getElementById('progressRendered');
        const remainingElem = document.getElementById('progressRemaining');
        const progressTextElem = document.getElementById('progressText');
        const progressBarElem = document.getElementById('progressBar');
        if (!renderedElem || !remainingElem || !progressTextElem || !progressBarElem) return;
        const remaining = Math.max(0, required - rendered);
        const percentage = required > 0 ? Math.round((rendered / required) * 100) : 0;
        renderedElem.textContent = rendered;
        remainingElem.textContent = remaining;
        progressTextElem.textContent = `${percentage}%`;
        const radius = progressBarElem.r.baseVal.value;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference - (percentage / 100) * circumference;
        progressBarElem.style.strokeDashoffset = offset;
    }

    function updateOffboardingCard(stats) {
        const offboardingCard = document.getElementById('offboardingCard');
        if (!offboardingCard) return;

        // Get the user's ID for the download link
        const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));
        const userId = loggedInUser ? loggedInUser.id : null;

        // --- NEW LOGIC HERE ---
        // 1. First, check if the status is APPROVED
        if (stats.offboarding_status === 'approved') {
            offboardingCard.innerHTML = `
                <h2 style="text-align: center;">Completion<br>Certificate</h2><br>
                <p class="request-text" style="color: rgb(2, 29, 68); font-weight: bold;">Congratulations!<br>Your request has been approved.</p>
                <a href="generate_certificate.php?intern_id=${userId}" target="_blank" id="downloadCertificateBtn" class="time-in-btn">
                    Download Certificate
                </a>`;
        }
        // 2. If not, check if it's PENDING
        else if (stats.offboarding_status === 'pending') {
            offboardingCard.innerHTML = `
                <h2 style="text-align: center;">Request<br>Off Boarding</h2><br>
                <p class="request-text" style="color: #ffc107; font-weight: bold;">YOUR REQUEST IS<br>PENDING FOR<br>APPROVAL</p>`;
        } 
        // 3. If not, check if hours are completed and a request can be made
        else if (stats.renderedHours >= stats.requiredHours && stats.requiredHours > 0) {
            offboardingCard.innerHTML = `
                <h2 style="text-align: center;">Request<br>Off Boarding</h2><br>
                <p class="request-text" style="color: green; font-weight: bold;">Congratulations!<br>You have completed your hours.</p>
                <button id="requestOffboardingBtn" class="time-in-btn" style="margin: 0 auto; display: block;">Request Off-boarding</button>`;
        } 
        // 4. Default state if hours are not yet completed
        else {
            offboardingCard.innerHTML = `
                <h2 style="text-align: center;">Request<br>Off Boarding</h2><br>
                <p class="request-text">YOUR REMAINING<br>HOURS IS NOT<br>YET OVER</p>`;
        }
    }

    async function fetchAnnouncements() {
        const announcementsList = document.getElementById('announcementsList');
        if (!announcementsList) return;

        try {
            const response = await fetch(`api_get_announcements.php?user_id=${loggedInUser.id}&context=user&t=${new Date().getTime()}`);
            if (!response.ok) throw new Error('Failed to fetch announcements.');
            
            const announcements = await response.json();
            announcementsList.innerHTML = '';

            if (announcements.length > 0) {
                announcements.sort((a, b) => new Date(b.event_date) - new Date(a.event_date));

                announcements.forEach(ann => {
                    const item = document.createElement('div');
                    item.className = 'announcement-item';
                    const imageHtml = ann.image_path 
                        ? `<img src="${ann.image_path}" alt="${ann.title}" style="max-width: 100%; border-radius: 8px; margin-bottom: 15px;">` 
                        : '';
                    const isInterested = ann.is_interested;
                    const buttonHtml = `
                        <button class="interested-btn" data-announcement-id="${ann.id}" ${isInterested ? 'disabled' : ''}>
                            <span class="material-symbols-outlined">thumb_up</span>
                            ${isInterested ? 'Interested' : 'Be Interested'}
                        </button>
                    `;
                    item.innerHTML = `
                        ${imageHtml}
                        <div class="announcement-header">
                            <div class="announcement-title">${ann.title}</div>
                            <div class="interest-count">${ann.interest_count || 0} interested</div>
                        </div>
                        <div class="announcement-date">${ann.posted_by || 'UIP Staff'} | ${ann.event_date_formatted || 'N/A'}</div>
                        <div class="announcement-status">Status: ${ann.status}</div>
                        <p class="announcement-content">${ann.content.replace(/\n/g, '<br>')}</p>
                        <div class="announcement-footer">
                            ${buttonHtml}
                        </div>
                    `;
                    announcementsList.appendChild(item);
                });
            } else {
                announcementsList.innerHTML = '<p>No announcements at the moment.</p>';
            }
        } catch (error) {
            console.error("Error fetching announcements:", error);
            announcementsList.innerHTML = '<p style="color: red;">Could not load announcements.</p>';
        }
    }

     document.getElementById('announcementsList').addEventListener('click', async (e) => {
        // Use .closest() to find the button, even if the user clicks the icon inside it
        const button = e.target.closest('.interested-btn');
        if (button) {
            const announcementId = button.dataset.announcementId;
            
            // --- CRITICAL CHECK: Make sure we found the announcement ID ---
            if (!announcementId) {
                console.error("Could not find announcement ID on the button!");
                showCustomAlert("Could not identify the announcement. Please refresh the page.", "error");
                return;
            }

            button.disabled = true;
            button.innerHTML = `<span class="material-symbols-outlined">hourglass_top</span> Processing...`;
            
            try {
                const response = await fetch('api_record_interest.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    // This object is now guaranteed to have the correct data
                    body: JSON.stringify({
                        announcementId: announcementId,
                        userId: loggedInUser.id // This comes from the global scope
                    })
                });
                
                const result = await response.json();
                if (!response.ok || !result.success) {
                    throw new Error(result.message || 'Failed to record interest.');
                }
                
                // Update UI on success
                button.innerHTML = `<span class="material-symbols-outlined">thumb_up</span> Interested`;
                const interestCountElem = button.closest('.announcement-item').querySelector('.interest-count');
                if(interestCountElem) {
                    const currentCount = parseInt(interestCountElem.textContent) || 0;
                    interestCountElem.textContent = `${currentCount + 1} interested`;
                }

            } catch (error) {
                console.error("Interest button error:", error);
                showCustomAlert(error.message, 'error');
                button.disabled = false; 
                button.innerHTML = `<span class="material-symbols-outlined">thumb_up</span> Be Interested`;
            }
        }
    });

    function updateTime() {
        const timeElem = document.getElementById('currentTime');
        const dayElem = document.getElementById('currentDay');
        const dateElem = document.getElementById('currentDate');
        if(timeElem && dayElem && dateElem) {
            const now = new Date();
            timeElem.textContent = now.toLocaleTimeString('en-US', { hour12: true, hour: '2-digit', minute: '2-digit', second: '2-digit' });
            dayElem.textContent = now.toLocaleDateString('en-US', { weekday: 'long' });
            dateElem.textContent = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
        }
    }

    function populateHeaderProfile() {
        const userAvatarDiv = document.querySelector('.user-profile .user-avatar');
        if (!userAvatarDiv) return;
        if (loggedInUser.picture_path && loggedInUser.picture_path.trim() !== '') {
            userAvatarDiv.innerHTML = `<img src="${loggedInUser.picture_path}" alt="Profile">`;
        } else {
            const nameParts = loggedInUser.full_name.split(' ');
            const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : nameParts[0][0];
            userAvatarDiv.textContent = initials.toUpperCase();
        }
    }
    
    async function pingActivity() {
        if (!loggedInUser) return;
        try {
            await fetch('api_ping.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: loggedInUser.id })
            });
            console.log('Activity ping sent.');
        } catch (error) {
            console.error('Ping failed:', error);
        }
    }

    // --- 3. UI EVENT LISTENERS ---
    const userProfile = document.querySelector('.user-profile');
    const userDropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');
    if (userProfile) { userProfile.addEventListener('click', (e) => { e.stopPropagation(); userDropdown?.classList.toggle('show'); }); }
    document.addEventListener('click', () => { userDropdown?.classList.remove('show'); });
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            if (loggedInUser) {
                try {
                    await fetch('api_logout.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId: loggedInUser.id })
                    });
                } catch (error) { console.error("Logout API call failed:", error); }
            }
            localStorage.clear();
            window.location.href = 'signin.html';
        });
    }

    document.addEventListener('click', async (e) => {
        // Check if the clicked element is the request button
        if (e.target && e.target.id === 'requestOffboardingBtn') {
            const button = e.target;
            button.disabled = true;
            button.textContent = 'Sending...';

            try {
                // Call the API we created
                const response = await fetch('api_request_offboarding.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    // No need to send user ID in the body as it's handled by the session on the server
                    body: JSON.stringify({}) 
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.message);

                showCustomAlert(result.message, 'success');
                // Reload the stats to update the card's appearance
                await loadUserStats(); 

            } catch (error) {
                showCustomAlert(error.message, 'error');
                button.disabled = false;
                button.textContent = 'Request Off-boarding';
            }
        }
    });

    const currentPage = window.location.pathname.split("/").pop();
    const sidebarLinks = document.querySelectorAll('.sidebar-links a');
    sidebarLinks.forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

        if (timeInBtn) {
            timeInBtn.addEventListener('click', handleTimeToggle);
        }

        document.getElementById('modalCloseBtn').addEventListener('click', () => {
        const modal = document.getElementById('customAlert');
        modal.classList.remove('show');
        setTimeout(() => modal.style.display = 'none', 300);
    });

    // --- 4. INITIAL PAGE LOAD ---
    personalizePage();
    loadUserStats();
    fetchAnnouncements();
    updateTime();
    setInterval(updateTime, 1000);
    pingActivity();
    setInterval(pingActivity, 60000);
    fetchUserStatus();
});