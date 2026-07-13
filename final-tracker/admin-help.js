document.addEventListener('DOMContentLoaded', () => {
    let loggedInUser = null; // A global variable to hold the fetched user data.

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
 * @param {object} userData - The user data object from the server.
 */
function populateHeaderUI(userData) {
    if (!userData) return;

    const userAvatarDiv = document.querySelector('.user-profile .user-avatar');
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
    
    /**
     * Sends an activity "ping" to the server to keep the user's session active.
     */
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

    // --- UI Event Listeners (Dropdown, Logout) ---
    const userProfile = document.querySelector('.user-profile');
    const userDropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');
    
    // Toggles the user profile dropdown
    if (userProfile) {
        userProfile.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevents the document click listener from firing immediately
            userDropdown?.classList.toggle('show');
        });
    }
    // Closes the dropdown if a click occurs outside of it
    document.addEventListener('click', () => {
        userDropdown?.classList.remove('show');
    });

    // Handles user logout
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

    // --- Sidebar Active Link Highlighting ---
    const currentPage = window.location.pathname.split("/").pop();
    const sidebarLinks = document.querySelectorAll('.sidebar-links a');
    sidebarLinks.forEach(link => {
        const linkPage = link.getAttribute('href');
        if (linkPage === currentPage) {
            link.classList.add('active');
        }
    });

    // =======================================================
    // --- REPORT MANAGEMENT LOGIC ---
    // =======================================================
    const modal = document.getElementById('reportModal');
    let currentReportId = null; // Stores the ID of the report being viewed in the modal
    
    /**
     * Sanitizes an HTML string by converting it to plain text to prevent XSS attacks.
     * @param {string} htmlString - The HTML string to sanitize.
     * @returns {string} The sanitized, plain text string.
     */
    function sanitizeHTML(htmlString) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = htmlString || '';
        return tempDiv.textContent || tempDiv.innerText || '';
    }

    /**
     * Opens the report modal and populates it with data from a specific report.
     * @param {object} report - The report object containing details to display.
     */
    window.openModal = function(report) {
        currentReportId = report.id;
        document.getElementById('modal-ticket-id').textContent = report.ticket_id;
        document.getElementById('modal-user-id').textContent = report.user_id;
        document.getElementById('modal-user-name').textContent = report.user_name;
        document.getElementById('modal-subject').textContent = report.subject;
        document.getElementById('modal-details').innerHTML = report.details; // Assumes details are safe or sanitized server-side
        document.getElementById('modal-files').innerHTML = report.files ? `<a href="${report.files}" target="_blank" rel="noopener noreferrer">View File</a>` : 'No file submitted.';
        document.getElementById('modal-reply-textarea').value = report.admin_reply || '';
        modal.style.display = 'flex';
    }

    /**
     * Closes the report modal and resets the current report ID.
     */
    window.closeModal = function() {
        modal.style.display = 'none';
        currentReportId = null;
    }

     /**
     * Shows a custom notification modal for success or error messages.
     * @param {string} message - The message to display.
     * @param {boolean} isSuccess - True for a success message, false for an error.
     */
    function showNotificationModal(message, isSuccess = true) {
        const modal = document.getElementById('notificationModal');
        const title = document.getElementById('notificationTitle');
        const msg = document.getElementById('notificationMessage');
        
        // Customize based on success or error
        if (isSuccess) {
            title.textContent = 'Success';
            title.style.color = '#28a745'; // Green
        } else {
            title.textContent = 'Error';
            title.style.color = '#dc3545'; // Red
        }
        
        msg.textContent = message;
        modal.style.display = 'flex';
    }

    /**
     * Sends the administrator's reply to the server for the currently open report.
     */
     async function sendReply() {
        if (!currentReportId) return;
        const replyText = document.getElementById('modal-reply-textarea').value;
        if (!replyText.trim()) {
            // Use the new modal for the validation error
            showNotificationModal('Reply cannot be empty.', false);
            return;
        }
        
        try {
            const response = await fetch(`api_handle_reply.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: currentReportId, reply: replyText })
            });
            const result = await response.json(); // Always try to get the JSON response
            
            if (!response.ok || !result.success) {
                // If the server responded with an error, show it
                throw new Error(result.message || 'Failed to send reply.');
            }
            
            closeModal(); // Close the main report modal
            showNotificationModal('Reply sent successfully!', true); // Show success notification
            loadReports(); // Refresh the table
        } catch (error) {
            console.error('Error sending reply:', error);
            showNotificationModal(`Error: ${error.message}`, false); // Show error notification
        }
    }

    /**
     * Updates a report's status to "Fixed" after confirmation.
     * @param {number} reportId - The ID of the report to update.
     */
    window.updateStatus = async function(reportId) {
        if (!confirm(`Are you sure you want to mark this report as "Fixed"?`)) return;

        try {
            await fetch(`api_update_status.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: reportId })
            });
            alert('Report status updated successfully!');
            loadReports(); // Refresh the table
        } catch (error) {
            console.error('Error updating status:', error);
            alert(`Error: ${error.message}`);
        }
    }

    /**
     * Fetches reports from the server, applies client-side filters, and renders them in the table.
     */
    async function loadReports() {
        const tableBody = document.getElementById('issuesTableBody');
        const statusFilter = document.getElementById('statusFilter').value;
        const searchTerm = document.getElementById('reportSearch').value.toLowerCase();

        try {
            const response = await fetch('api_get_reports.php');
            const result = await response.json();
            
            let reports = result.data || [];

            // 1. Filter by selected status
            if (statusFilter !== 'all') {
                reports = reports.filter(report => report.status === statusFilter);
            }
            
            // 2. Filter by search term across all report fields
            if (searchTerm) {
                reports = reports.filter(report => 
                    Object.values(report).some(value => 
                        String(value).toLowerCase().includes(searchTerm)
                    )
                );
            }

            tableBody.innerHTML = ''; // Clear existing table rows
            if (reports.length > 0) {
                reports.forEach(report => {
                    const row = document.createElement('tr');
                    // Safely encode the report object to be passed to the onclick function
                    const reportString = JSON.stringify(report).replace(/'/g, "&apos;");
                    const plainTextDetails = sanitizeHTML(report.details);
                    
                    const viewButton = `<button class="btn btn-view" onclick='openModal(${reportString})'>View/Reply</button>`;
                    const fixedButton = `<button class="btn btn-fixed" onclick="updateStatus(${report.id})"><span class="material-symbols-outlined">check</span></button>`;
                    
                    row.innerHTML = `
                        <td>${report.user_id || 'N/A'}</td>
                        <td>${report.user_name || 'N/A'}</td>
                        <td>${report.ticket_id}</td>
                        <td>${report.subject}</td>
                        <td title="${plainTextDetails}">${plainTextDetails.substring(0, 15)}...</td>
                        <td>${report.files ? `<a href="${report.files}" target="_blank">Link</a>` : 'None'}</td>
                        <td>${report.status}</td>
                        <td><div class="action-group">${viewButton} ${report.status === 'Pending' ? fixedButton : ''}</div></td>
                    `;
                    tableBody.appendChild(row);
                });
            } else {
                tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 40px;">No reports match your filters.</td></tr>`;
            }
        } catch (error) { 
            console.error('Error fetching reports:', error);
            tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: red;">Error loading data.</td></tr>`;
        }
    }

    // --- INITIALIZATION ---

    // Load reports when the page first loads
    loadReports();

    // Set up event listeners for filters and modal buttons
    document.getElementById('modal-send-reply-btn').addEventListener('click', sendReply);
    window.addEventListener('click', (event) => { if (event.target == modal) closeModal(); });
    document.getElementById('statusFilter').addEventListener('change', loadReports);
    document.getElementById('reportSearch').addEventListener('input', loadReports);
    document.getElementById('notificationOkBtn').addEventListener('click', () => {
    document.getElementById('notificationModal').style.display = 'none';
    });

    // --- INITIALIZATION ---
    // This function call starts the entire process.
    fetchAndPopulateHeader().then(() => {
        // This code runs only AFTER the header has been successfully fetched and populated.
        if (loggedInUser) {
            // Now, load all the data specific to the help/reports page.
            loadReports();

            // Set up event listeners for filters and modal buttons
            document.getElementById('modal-send-reply-btn').addEventListener('click', sendReply);
            window.addEventListener('click', (event) => { if (event.target == modal) closeModal(); });
            document.getElementById('statusFilter').addEventListener('change', loadReports);
            document.getElementById('reportSearch').addEventListener('input', loadReports);

            // Start the activity pinging service.
            pingActivity();
            setInterval(pingActivity, 60000);
        }
    });
});