document.addEventListener('DOMContentLoaded', () => {
let loggedInUser = null; // A global variable to hold the fetched user data.
// =======================================================
// --- FUNCTION DEFINITIONS ---
// =======================================================

// --- Function to load dashboard summary stats ---
async function loadDashboardStats() {
    try {
        const response = await fetch('api_get_admin_stats.php');
        if (!response.ok) throw new Error(`Server error: ${response.statusText}`);
        const result = await response.json();
        document.getElementById('totalUsersStat').textContent = result.data.totalUsers;
        document.getElementById('totalInternsStat').textContent = result.data.totalInterns;
        document.getElementById('totalStaffStat').textContent = result.data.totalStaff;
    } catch (error) {
        console.error("Could not load dashboard stats:", error);
        document.getElementById('totalUsersStat').textContent = 'N/A';
        document.getElementById('totalInternsStat').textContent = 'N/A';
        document.getElementById('totalStaffStat').textContent = 'N/A';
    }
}

// --- Functions for Announcements ---
const announcementForm = document.getElementById('announcementForm');
const announcementsList = document.getElementById('announcementsList');

// Renders the list of announcements, now including images AND the interest count
const renderAnnouncements = (announcements) => {
    if (!announcementsList) return;
    announcementsList.innerHTML = ''; // Clear the current list

    if (announcements.length === 0) {
        announcementsList.innerHTML = '<p>No announcements found.</p>';
        return;
    }
    
    // Sort announcements by event date, newest first
    announcements.sort((a, b) => new Date(b.event_date) - new Date(a.event_date));

    announcements.forEach(ann => {
        const item = document.createElement('div');
        item.className = 'announcement-item';

        const imageHtml = ann.image_path
            ? `<img src="${ann.image_path}" alt="${ann.title}" style="max-width: 100%; border-radius: 8px; margin-bottom: 15px;">`
            : '';

        item.innerHTML = `
            ${imageHtml}
            <div class="announcement-header">
                <div class="announcement-title">${ann.title}</div>
                <div class="interest-display" title="${ann.interest_count || 0} user(s) are interested">
                    <span class="material-symbols-outlined">group</span>
                    <span>${ann.interest_count || 0} Interested</span>
                </div>
            </div>
            <div class="announcement-date">${ann.posted_by || 'UIP Staff'} | Event Date: ${ann.event_date_formatted || 'N/A'}</div>
            <div class="announcement-status">Status: ${ann.status}</div>
            <p class="announcement-content">${ann.content.replace(/\n/g, '<br>')}</p>
            <div class="announcement-actions">
                <button class="edit-btn" onclick='editAnnouncement(${JSON.stringify(ann)})'>Edit</button>
                <button class="delete-btn" onclick="deleteAnnouncement(${ann.id})">Delete</button>
            </div>
        `;
        announcementsList.appendChild(item);
    });
}; // <-- *** ITO ANG NAWAWALANG BRACE NA IDINAGDAG KO ***

// Fetches all announcements from the server
const fetchAnnouncements = async () => {
    if (!announcementsList) return;
    try {
        const response = await fetch(`api_get_announcements.php?t=${new Date().getTime()}`);
        if (!response.ok) throw new Error('Failed to fetch announcements.');
        const announcements = await response.json();
        renderAnnouncements(announcements);
    } catch (error) {
        console.error("Error fetching announcements:", error);
    }
};

// Resets the form to its default "Add" state
window.resetForm = () => {
    announcementForm.reset();
    document.getElementById('announcementId').value = '';
    document.getElementById('currentImageDisplay').innerHTML = '';
    announcementForm.querySelector('button[type="submit"]').textContent = 'Add Announcement';
};

// Handles the form submission for BOTH adding and updating
if (announcementForm) {
    announcementForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = new FormData();
        const announcementId = document.getElementById('announcementId').value;

        formData.append('id', announcementId);
        formData.append('title', document.getElementById('announcementTitle').value);
        formData.append('content', document.getElementById('announcementContent').value);
        formData.append('posted_by', document.getElementById('announcementPostedBy').value);
        formData.append('event_date', document.getElementById('announcementEventDate').value);
        formData.append('status', document.getElementById('announcementStatus').value);

        const imageInput = document.getElementById('announcementImage');
        if (imageInput.files.length > 0) {
            formData.append('eventImage', imageInput.files[0]);
        }

        const apiEndpoint = announcementId ? 'api_update_announcement.php' : 'api_add_announcement.php';

        try {
            const response = await fetch(apiEndpoint, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Server error: ${errorText}`);
            }

            await fetchAnnouncements();
            resetForm();

        } catch (error) {
            console.error("Error submitting announcement:", error);
            alert("Failed to save announcement. Please check the console for details.");
        }
    });
}

// Populates the form with data for editing
window.editAnnouncement = (announcement) => {
    document.getElementById('announcementId').value = announcement.id;
    document.getElementById('announcementTitle').value = announcement.title;
    document.getElementById('announcementContent').value = announcement.content;
    document.getElementById('announcementPostedBy').value = announcement.posted_by;
    document.getElementById('announcementEventDate').value = announcement.event_date;
    document.getElementById('announcementStatus').value = announcement.status;
    
    const currentImageDiv = document.getElementById('currentImageDisplay');
    if (announcement.image_path) {
        currentImageDiv.innerHTML = `<p style="font-size: 0.8rem; margin-bottom: 5px;">Current Image:</p><img src="${announcement.image_path}" width="100">`;
    } else {
        currentImageDiv.innerHTML = '';
    }

    announcementForm.querySelector('button[type="submit"]').textContent = 'Update Announcement';
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Deletes an announcement after confirmation
window.deleteAnnouncement = async (id) => {
    const confirmed = await showConfirmationModal(
        'Confirm Deletion', // This is the modal title
        'Are you sure you want to delete this announcement? This action cannot be undone.' // This is the message
    );
     if (confirmed) {
        try {
            const response = await fetch('api_delete_announcement.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: id })
            });
            if (!response.ok) throw new Error('Failed to delete.');
            
            await fetchAnnouncements();
            resetForm();

             showNotificationModal('Success', 'The announcement has been deleted successfully.');

        } catch(error) {
            console.error('Error deleting announcement:', error);
            showNotificationModal('Error', 'Failed to delete the announcement. Please try again.');
        }
    }
};

// --- Functions for Account Approvals ---
const fetchPendingUsers = async () => {
    const approvalList = document.getElementById('approvalList');
    if (!approvalList) return;
    try {
        const response = await fetch('api_get_pending_users.php');
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Server returned an error: ${response.statusText}. Response: ${errorText}`);
        }
        const pendingUsers = await response.json();
        approvalList.innerHTML = '';

        if (pendingUsers.length === 0) {
            approvalList.innerHTML = '<p>No pending approval requests.</p>';
            return;
        }

        pendingUsers.forEach(user => {
            let avatarHtml = '';
            if (user.picture_path && user.picture_path.trim() !== '') {
                avatarHtml = `<img src="${user.picture_path}" alt="Profile">`;
            } else {
                const initials = user.full_name.split(' ').map(n => n[0]).join('');
                avatarHtml = initials.toUpperCase();
            }

            const userItem = document.createElement('div');
            userItem.className = 'approval-item';
            userItem.innerHTML = `
                <div class="user-info">
                    <div class="user-avatar">${avatarHtml}</div>
                    <div class="user-details">
                        <h4>${user.full_name}</h4>
                        <p>${user.role}</p>
                    </div>
                </div>
                <div class="approval-actions">
                    <button class="approve-btn" onclick="handleApproval(${user.id}, true)">Approve</button>
                    <button class="deny-btn" onclick="handleApproval(${user.id}, false)">Deny</button>
                </div>
            `;
            approvalList.appendChild(userItem);
        });
    } catch (error) {
        console.error("Error fetching pending users:", error);
        approvalList.innerHTML = '<p style="color: red;">Error loading pending users. Check the console.</p>';
    }
};

const fetchOffboardingRequests = async () => {
    const offboardingList = document.getElementById('offboardingList');
    if (!offboardingList) return;

    try {
        const response = await fetch('api_get_offboarding_requests.php');
        const requests = await response.json();

        offboardingList.innerHTML = ''; // Clear the list

        if (requests.error) {
            throw new Error(requests.details || requests.error);
        }

        if (requests.length === 0) {
            offboardingList.innerHTML = '<p>No pending off-boarding requests.</p>';
            return;
        }

        requests.forEach(req => {
            const item = document.createElement('div');
            item.className = 'approval-item'; 
            // Add a unique ID to make it easy to remove
            item.setAttribute('data-request-row-id', req.id); 
            
            item.innerHTML = `
                <div class="user-info">
                    <div class="user-details">
                        <h4>${req.name}</h4>
                        <p>Date: ${req.date_requested}</p>
                    </div>
                </div>
                <div class="approval-actions">
                    <button class="approve-btn" data-request-id="${req.id}" data-user-id="${req.intern_id}">Approve</button>
                    <button class="deny-btn" data-request-id="${req.id}" data-user-id="${req.intern_id}">Decline</button>
                </div>
            `;
            offboardingList.appendChild(item);
        });

    } catch (error) {
        console.error('Failed to load off-boarding requests:', error);
        offboardingList.innerHTML = `<p style="color: red;">Error loading requests: ${error.message}</p>`;
    }
};

// =======================================================
// --- EVENT LISTENERS & GLOBAL FUNCTIONS ---
// =======================================================

window.handleApproval = async (userId, isApproved) => {
    await fetch('api_handle_approval.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, isApproved })
    });
    fetchPendingUsers();
};

/**
 * Handles the approval or denial of an off-boarding request.
 * @param {string} requestId - The ID of the request from the offboarding_requests table.
 * @param {string} userId - The ID of the user.
 * @param {string} action - Either 'approve' or 'decline'.
 */
async function handleOffboardingAction(requestId, userId, action) {
    // use the confirmation modal
    const confirmed = await showConfirmationModal(
        `Confirm ${action.charAt(0).toUpperCase() + action.slice(1)}`,
        `Are you sure you want to ${action} this request?`
    );

    if (!confirmed) {
        return; // stop if the user clicks "Cancel"
    }

    try {
        const response = await fetch('api_update_offboarding_status.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ requestId, userId, action })
        });
        const result = await response.json();
        if (!result.success) throw new Error(result.message);

        // use the custom modal for success messages
        showNotificationModal('Success', result.message);
        
        const rowToRemove = document.querySelector(`[data-request-row-id='${requestId}']`);
        if (rowToRemove) rowToRemove.remove();

        const offboardingList = document.getElementById('offboardingList');
        if (offboardingList.children.length === 0) {
             offboardingList.innerHTML = '<p>No pending off-boarding requests.</p>';
        }

    } catch (error) {
        // use the custom modal for errors as well
        showNotificationModal('Error', error.message);
        console.error(`Failed to ${action} request:`, error);
    }
}

// Add an event listener to the off-boarding requests container
const offboardingList = document.getElementById('offboardingList');
if (offboardingList) {
    offboardingList.addEventListener('click', (e) => {
        const target = e.target;
        const requestId = target.dataset.requestId;
        const userId = target.dataset.userId;

        if (!requestId || !userId) return;

        if (target.classList.contains('approve-btn')) {
            handleOffboardingAction(requestId, userId, 'approve');
        } else if (target.classList.contains('deny-btn')) {
            handleOffboardingAction(requestId, userId, 'decline');
        }
    });
}

/**
 * Fetches the logged-in user's profile data from the server.
 * This ensures the displayed information is always up-to-date.
 */
async function fetchAndPopulateHeader() {
    try {
        const response = await fetch('api_get_profile.php');
        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                window.location.href = 'signin.html';
            }
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const result = await response.json();
        if (result.success) {
            loggedInUser = result.data; // Store the fresh data globally.
            localStorage.setItem('loggedInUser', JSON.stringify(loggedInUser)); // Update localStorage.
            populateHeaderUI(loggedInUser); // Update the visual elements.
        } else {
            throw new Error(result.message || "Failed to get profile data.");
        }
    } catch (error) {
        console.error("Could not load profile data:", error);
    }
}

/**
 * Updates the header UI elements (avatar, name, role) with the provided user data.
 * @param {object} userData - The user data object fetched from the server.
 */
function populateHeaderUI(userData) {
    if (!userData) return;

    const userAvatarDiv = document.getElementById('userAvatar');
    const userNameElem = document.getElementById('userName');
    const userRoleElem = document.getElementById('userRole');

    if (!userAvatarDiv || !userNameElem || !userRoleElem) return;

    userNameElem.textContent = userData.full_name || 'User Name';
    userRoleElem.textContent = userData.role ? (userData.role.charAt(0).toUpperCase() + userData.role.slice(1)) : 'Admin';

    if (userData.picture_path && userData.picture_path.trim() !== '') {
        userAvatarDiv.innerHTML = `<img src="${userData.picture_path}" alt="Profile">`;
    } else {
        const nameParts = (userData.full_name || 'Admin User').split(' ');
        const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : nameParts[0][0];
        userAvatarDiv.textContent = initials.toUpperCase();
    }
}

async function pingActivity() {
    // Use the globally stored user data instead of reading from localStorage every time
    if (!loggedInUser) return; 

    try {
        await fetch('api_ping.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: loggedInUser.id }) // Assumes user ID is 'id'
        });
    } catch (error) {
        console.error('Ping failed:', error);
    }
}

const userProfile = document.querySelector('.user-profile');
const userDropdown = document.getElementById('userDropdown');
const logoutBtn = document.getElementById('logoutBtn');

if (userProfile) {
    userProfile.addEventListener('click', (e) => {
        e.stopPropagation();
        userDropdown?.classList.toggle('show');
    });
}
document.addEventListener('click', () => {
    userDropdown?.classList.remove('show');
});

if (logoutBtn) {
    logoutBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        if (loggedInUser) {
            try {
                // Inform the server about the logout (no body needed for session-based logout)
                await fetch('api_logout.php'); 
            } catch (error) { console.error("Logout API call failed:", error); }
        }
        localStorage.clear(); // Clear local session
        window.location.href = 'signin.html'; // Redirect to sign-in page
    });
}

const currentPage = window.location.pathname.split("/").pop();
const sidebarLinks = document.querySelectorAll('.sidebar-links a');

sidebarLinks.forEach(link => {
    const linkPage = link.getAttribute('href');
    if (linkPage === currentPage) {
        link.classList.add('active');
    }
});

/**
 * Shows a custom notification modal (for success/error messages).
 * @param {string} title - The title of the modal.
 * @param {string} message - The message to display.
 */
function showNotificationModal(title, message) {
    // This assumes you have a modal with these IDs in your HTML
    // You might need to add this HTML from the manageuser page if it's not here
    const modal = document.getElementById('notificationModal');
    const titleElem = document.getElementById('notificationTitle');
    const msgElem = document.getElementById('notificationMessage');
    const okBtn = document.getElementById('notificationOkBtn');

    if (!modal) { // Fallback to alert if modal doesn't exist on this page
        alert(`${title}: ${message}`);
        return;
    }

    titleElem.textContent = title;
    msgElem.textContent = message;

    okBtn.onclick = () => modal.classList.remove('show');
    modal.classList.add('show');
}

/**
 * Shows a custom confirmation modal and waits for the user's choice.
 * @param {string} title - The title of the modal.
 * @param {string} message - The confirmation message.
 * @returns {Promise<boolean>} - A promise that resolves to true if OK is clicked, false otherwise.
 */
function showConfirmationModal(title, message) {
    return new Promise((resolve) => {
        // This also assumes you have a confirmation modal in your HTML
        const modal = document.getElementById('confirmModal');
        if (!modal) { // Fallback to confirm if modal doesn't exist
            resolve(confirm(message));
            return;
        }
        
        const titleElem = document.getElementById('confirmTitle');
        const msgElem = document.getElementById('confirmMessage');
        const okBtn = document.getElementById('confirmOkBtn');
        const cancelBtn = document.getElementById('confirmCancelBtn');

        titleElem.textContent = title;
        msgElem.textContent = message;

        const cleanup = () => {
            okBtn.onclick = null;
            cancelBtn.onclick = null;
            modal.classList.remove('show');
        };

        okBtn.onclick = () => {
            cleanup();
            resolve(true); // User clicked OK
        };
        cancelBtn.onclick = () => {
            cleanup();
            resolve(false); // User clicked Cancel
        };
        
        modal.classList.add('show');
    });
}

// --- Initial Page Load ---
// This function call starts the entire process.
fetchAndPopulateHeader().then(() => {
    // This code runs only AFTER the header has been successfully fetched and populated.
    if (loggedInUser) {
        // Now, load all the data specific to the dashboard page.
        loadDashboardStats();
        fetchPendingUsers();
        fetchOffboardingRequests();
        fetchAnnouncements();

        // Start the activity pinging service.
        pingActivity(); // Ping immediately on load.
        setInterval(pingActivity, 60000); // Continue to ping every 60 seconds.
    }
});

}
);