document.addEventListener('DOMContentLoaded', () => {
    // --- 1. Generate Ticket ID ---
    function generateTicketId() {
        const year = new Date().getFullYear();
        const randomChars = Math.random().toString(36).substring(2, 12).toUpperCase();
        return `${year}-${randomChars}`;
    }
    document.getElementById('ticket-id').value = generateTicketId();

    // --- 2. Initialize Quill Editor ---
    var quill = new Quill('#editor', {
        theme: 'snow',
        modules: {
            toolbar: [
                [{ 'header': [1, 2, 3, false] }],
                ['bold', 'italic', 'underline'],
                [{'list': 'ordered'}, {'list': 'bullet'}],
                ['link', 'image']
            ]
        }
    });

    // --- 3. Handle Form Submission ---
    const reportForm = document.getElementById('reportForm');
    if (reportForm) {
        reportForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const reportData = {
                 ticketId: document.getElementById('ticket-id').value,
                 subject: document.getElementById('subject').value,
                 details: quill.root.innerHTML,
                 files: document.getElementById('files').value || null
            };

            try {
                const response = await fetch('api_add_report.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(reportData)
                });
                
                const result = await response.json();
                
                if (!response.ok || !result.success) {
                    throw new Error(result.message || 'Failed to submit report.');
                }
                
                showNotificationModal('Report submitted successfully!', true);

                document.getElementById('modalCloseBtn').onclick = () => {
                    document.getElementById('notificationModal').classList.remove('show');
                    window.location.href = 'user-help-log.html';
                };

            } catch (error) {
                console.error('Error submitting report:', error);
                showNotificationModal(error.message, false);
            }
        });
    }

    // --- 4. Helper & Utility Functions ---

    // --- highlight-start ---
    // === THIS NEW FUNCTION FIXES THE HEADER AND PROTECTS THE PAGE ===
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

                // Populate header with FRESH data from the server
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
            // If anything fails, it's safest to redirect to login
            window.location.href = 'signin.html';
        }
    }
    // --- highlight-end ---

    function showNotificationModal(message, isSuccess = true) {
        const modal = document.getElementById('notificationModal');
        const titleElem = document.getElementById('modalTitle');
        const messageElem = document.getElementById('modalMessage');
        const contentElem = modal.querySelector('.modal-content');

        titleElem.textContent = isSuccess ? 'Success' : 'Error';
        messageElem.textContent = message.replace('Error: ', '');
        
        contentElem.classList.remove('success', 'error');
        contentElem.classList.add(isSuccess ? 'success' : 'error');
        
        modal.classList.add('show');
    }

    async function pingActivity() {
        try {
            // Server session identifies the user, no need to send ID
            await fetch('api_ping.php', { method: 'POST' });
        } catch (error) {
            console.error('Ping failed:', error);
        }
    }

    // --- 5. UI Event Listeners ---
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
                // Server session identifies the user, no need to send ID
                await fetch('api_logout.php', { method: 'POST' });
            } catch (error) { console.error("Logout API call failed:", error); }
            localStorage.clear();
            window.location.href = 'signin.html';
        });
    }

    const currentPage = window.location.pathname.split("/").pop();
    const sidebarLinks = document.querySelectorAll('.sidebar-links a');
    sidebarLinks.forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

     document.getElementById('modalCloseBtn').addEventListener('click', () => {
        document.getElementById('notificationModal').classList.remove('show');
    });

    // --- 6. Initial Calls & Intervals ---
    loadAndPopulateHeaderProfile(); // <-- This runs our new function on page load
    pingActivity();
    setInterval(pingActivity, 60000);
});