// Wait for the DOM to be fully loaded before running the script
document.addEventListener('DOMContentLoaded', () => {

    /**
     * Populates the header with the logged-in user's information from localStorage.
     * This includes their name, role, and avatar (picture or initials).
     */
    function populateHeaderProfile() {
        // 1. Get user data from localStorage
        const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));
        if (!loggedInUser) {
            console.log("No user is logged in.");
            return; // Exit if no user is found
        }

        // 2. Find the HTML elements to update
        const userAvatarDiv = document.getElementById('userAvatar');
        const userNameElem = document.getElementById('userName');
        const userRoleElem = document.getElementById('userRole');

        // 3. Safety check to ensure elements exist
        if (!userAvatarDiv || !userNameElem || !userRoleElem) {
            console.error("Could not find all required header profile elements.");
            return;
        }

        // 4. Update the text content for name and role
        userNameElem.textContent = loggedInUser.full_name;
        // Capitalize the first letter of the role (e.g., "admin" -> "Admin")
        userRoleElem.textContent = loggedInUser.role.charAt(0).toUpperCase() + loggedInUser.role.slice(1);

        // 5. Update the avatar based on whether a picture path exists
        if (loggedInUser.picture_path && loggedInUser.picture_path.trim() !== '') {
            userAvatarDiv.innerHTML = `<img src="${loggedInUser.picture_path}" alt="Profile">`;
        } else {
            // Fallback to using initials if no picture is available
            const nameParts = loggedInUser.full_name.split(' ');
            const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : nameParts[0][0];
            userAvatarDiv.textContent = initials.toUpperCase();
        }
    }

    /**
     * Sends a periodic "ping" to the server to update the user's last activity time.
     */
    async function pingActivity() {
        const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));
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

    // --- UI LISTENERS (DROPDOWN, LOGOUT) ---
    const userProfile = document.querySelector('.user-profile');
    const userDropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');

    // Handle the user profile dropdown menu
    if (userProfile) {
        userProfile.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent click from bubbling up to the document
            userDropdown?.classList.toggle('show');
        });
    }
    // Close the dropdown if clicking anywhere else on the page
    document.addEventListener('click', () => {
        userDropdown?.classList.remove('show');
    });

    // Handle the logout button click
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            const userToLogOut = JSON.parse(localStorage.getItem('loggedInUser'));
            if (userToLogOut) {
                try {
                    // Inform the server about the logout
                    await fetch('api_logout.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId: userToLogOut.id })
                    });
                } catch (error) { console.error("Logout API call failed:", error); }
            }
            localStorage.clear(); // Clear local session
            window.location.href = 'signin.html'; // Redirect to sign-in page
        });
    }

    // --- SIDEBAR ACTIVE LINK LOGIC ---
    // Finds the current page's filename (e.g., "admin-developers.html")
    const currentPage = window.location.pathname.split("/").pop();
    const sidebarLinks = document.querySelectorAll('.sidebar-links a');

    // Loop through all sidebar links and add the 'active' class to the one that matches the current page
    sidebarLinks.forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // =======================================================
    // --- INITIAL PAGE LOAD ---
    // =======================================================
    populateHeaderProfile(); // Populate user info on load
    pingActivity(); // Send initial activity ping
    setInterval(pingActivity, 60000); // Send a ping every 60 seconds

});