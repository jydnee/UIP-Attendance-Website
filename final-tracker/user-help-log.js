document.addEventListener('DOMContentLoaded', () => {

    // --- NEW FUNCTION TO LOAD PROFILE AND PROTECT THE PAGE ---
    async function loadAndPopulateHeaderProfile() {
        try {
            const response = await fetch(`api_get_user_stats.php?t=${new Date().getTime()}`);
            if (!response.ok) {
                if (response.status === 401) {
                    alert('Session expired. Please log in again.');
                    window.location.href = 'signin.html';
                }
                throw new Error('Could not fetch user profile.');
            }

            const result = await response.json();
            if (result.success && result.data) {
                const user = result.data;

                document.getElementById('userName').textContent = user.fullName;
                document.getElementById('userRole').textContent = user.role;
                
                const userAvatarDiv = document.querySelector('.user-profile .user-avatar');
                if (!userAvatarDiv) return;

                if (user.picturePath && user.picturePath.trim() !== '') {
                    userAvatarDiv.innerHTML = `<img src="${user.picturePath}" alt="Profile">`;
                } else {
                    const nameParts = user.fullName.split(' ');
                    const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : user.fullName[0];
                    userAvatarDiv.textContent = initials.toUpperCase();
                }
            } else {
                 throw new Error(result.message || 'Failed to get user data.');
            }
        } catch (error) {
            console.error("Failed to load header profile:", error);
            window.location.href = 'signin.html';
        }
    }

    // --- Logic to Fetch and Display User-Specific Reports ---
   async function loadMyReports() {
        const tableBody = document.getElementById('issuesTableBody');
        try {
            // --- highlight-start ---
            // === THIS IS THE FIX ===
            // The server knows who the user is from the session, so we don't need to check for loggedInUser here.
            // --- highlight-end ---
            const response = await fetch(`api_get_my_reports.php?t=${new Date().getTime()}`);
            if (!response.ok) {
                throw new Error(`Server returned an error: ${response.status}`);
            }

            const result = await response.json();
            if (!result.success) {
                throw new Error(result.message || 'The API returned an error.');
            }

            const myReports = result.data;
            tableBody.innerHTML = '';

            if (myReports && myReports.length > 0) {
                myReports.forEach(report => {
                    const row = document.createElement('tr');
                    row.innerHTML = `
                        <td>${report.ticket_id}</td>
                        <td>${report.subject}</td>
                        <td class="status-${report.status.toLowerCase()}">${report.status}</td>
                        <td>${report.admin_reply || 'No reply yet.'}</td>
                    `;
                    tableBody.appendChild(row);
                });
            } else {
                tableBody.innerHTML = `<tr class="no-data"><td colspan="4">You have not submitted any reports.</td></tr>`;
            }
        } catch (error) {
            console.error('An error occurred while fetching reports:', error);
            tableBody.innerHTML = `<tr class="no-data"><td colspan="4">Error loading data.</td></tr>`;
        }
    }
    
    async function pingActivity() {
        try {
            // --- highlight-start ---
            // === ANOTHER FIX ===
            // Removed the part that reads from localStorage. The server knows who we are.
            // --- highlight-end ---
            await fetch('api_ping.php', { method: 'POST' });
        } catch (error) {
            console.error('Ping failed:', error);
        }
    }

    // --- UI Listeners (Dropdown, Logout, etc.) ---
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
            try {
                // --- highlight-start ---
                // === FINAL FIX ===
                // Server session handles logout, no need to send user ID.
                // --- highlight-end ---
                await fetch('api_logout.php', { method: 'POST' });
            } catch (error) { console.error("Logout API call failed:", error); }
            localStorage.clear();
            window.location.href = 'signin.html';
        });
    }

    // --- SIDEBAR ACTIVE LINK ---
    const currentPage = window.location.pathname.split("/").pop(); 
    const sidebarLinks = document.querySelectorAll('.sidebar-links a');
    sidebarLinks.forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // --- INITIAL PAGE LOAD ---
    loadAndPopulateHeaderProfile();
    loadMyReports();
    pingActivity();
    setInterval(pingActivity, 60000);
});