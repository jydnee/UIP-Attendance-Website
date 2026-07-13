document.addEventListener('DOMContentLoaded', () => {

    // --- UNIVERSAL PROFILE HEADER FUNCTION ---
    async function loadAndPopulateHeaderProfile() {
        try {
            const response = await fetch(`api_get_user_stats.php?t=${new Date().getTime()}`);
            if (!response.ok) {
                if (response.status === 401) {
                    window.location.href = 'signin.html'; // Protects the page
                }
                throw new Error('Could not fetch user profile.');
            }

            const result = await response.json();
            if (result.success && result.data) {
                const user = result.data;

                const userAvatarDiv = document.getElementById('userAvatar');
                const userNameElem = document.getElementById('userName');
                const userRoleElem = document.getElementById('userRole');

                if (!userAvatarDiv || !userNameElem || !userRoleElem) return;

                // Populate header with FRESH data
                userNameElem.textContent = user.fullName;
                userRoleElem.textContent = user.role;

                if (user.picturePath && user.picturePath.trim() !== '') {
                    userAvatarDiv.innerHTML = `<img src="${user.picturePath}" alt="Profile">`;
                } else {
                    const nameParts = user.fullName.split(' ');
                    const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : user.fullName[0];
                    userAvatarDiv.textContent = initials.toUpperCase();
                }
            }
        } catch (error) {
            console.error("Failed to load header profile:", error);
        }
    }

    // --- PING ACTIVITY FUNCTION ---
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

    // --- UI LISTENERS (DROPDOWN, LOGOUT, ETC.) ---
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
            const userToLogOut = JSON.parse(localStorage.getItem('loggedInUser'));
            if (userToLogOut) {
                try {
                    await fetch('api_logout.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId: userToLogOut.id })
                    });
                } catch (error) { console.error("Logout API call failed:", error); }
            }
            localStorage.clear();
            window.location.href = 'signin.html';
        });
    }

    // --- SIDEBAR ACTIVE LINK LOGIC ---
    const currentPage = window.location.pathname.split("/").pop();
    const sidebarLinks = document.querySelectorAll('.sidebar-links a');
    sidebarLinks.forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // --- INITIAL PAGE LOAD ---
    loadAndPopulateHeaderProfile();
    pingActivity(); 
    setInterval(pingActivity, 60000); 

});