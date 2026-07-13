document.addEventListener('DOMContentLoaded', function() {
    let loggedInUser = null;

    // --- 1. MAIN FUNCTION TO LOAD INITIAL PAGE DATA ---
    async function loadPageDataAndInitialize() {
        try {
            const response = await fetch('api_get_attendance_page_data.php');
            if (response.status === 401) {
                alert('Session expired. Please log in again.');
                window.location.href = 'signin.html';
                return;
            }
            if (!response.ok) throw new Error('Failed to fetch initial page data.');
            
            const data = await response.json();
            if (!data.success) throw new Error(data.message);
            
            loggedInUser = data.user; 
            const user = data.user;

            // Populate user-specific elements
            document.getElementById('userProfileName').textContent = user.fullName;
            document.getElementById('userProfileRole').textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);
            
            const userAvatarDiv = document.getElementById('userAvatar');
            if (user.picturePath && user.picturePath.trim() !== '') {
                userAvatarDiv.innerHTML = `<img src="${user.picturePath}" alt="Profile">`;
            } else {
                const nameParts = user.fullName.split(' ');
                const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : nameParts[0][0];
                userAvatarDiv.textContent = initials.toUpperCase();
            }

           document.getElementById('requiredHours').textContent = parseInt(user.requiredHours || 0);
            document.getElementById('renderedHours').textContent = parseInt(user.renderedHours || 0);
            document.getElementById('remainingHours').textContent = parseInt(user.remainingHours || 0);
            document.getElementById('deductedHours').textContent = parseInt(user.deductedHours || 0);

            initializeAttendanceFeatures();

        } catch (error) {
            console.error("Error loading page data:", error);
            document.body.innerHTML = `<h1>Error Loading Page</h1><p>Could not load initial data. Please try to <a href="signin.html">log in</a> again. Details: ${error.message}</p>`;
        }
    }

    // --- 2. FUNCTION TO INITIALIZE ATTENDANCE-SPECIFIC FEATURES ---
    function initializeAttendanceFeatures() {
        const grid = document.getElementById('attendanceGrid');
        const paginationContainer = document.getElementById('pagination');
        const toggleButton = document.getElementById('btnToggle');
        const timeElement = document.getElementById('time');
        const dateElement = document.getElementById('date');
        const statusFilter = document.getElementById('statusFilter');
        const orderFilter = document.getElementById('orderFilter');
        const searchFilter = document.getElementById('searchFilter');
        
        let attendanceData = [], currentPage = 1, itemsPerPage = 8, currentUserStatus = {};

        if (!grid || !paginationContainer || !toggleButton || !timeElement || !dateElement || !statusFilter || !orderFilter || !searchFilter) {
            console.error("A critical attendance element is missing from the page.");
            return; 
        }
        
        function showCustomAlert(message, type = 'error') {
            const modal = document.getElementById('customAlert');
            const titleElem = document.getElementById('modalTitle');
            const messageElem = document.getElementById('modalMessage');
            const iconElem = document.getElementById('modalIcon');
            const contentElem = modal.querySelector('.modal-content');

            messageElem.textContent = message.replace('Error: ', '');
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
            modal.style.display = 'flex';
            setTimeout(() => modal.classList.add('show'), 10);
        }
        
        document.getElementById('modalCloseBtn').addEventListener('click', () => {
            const modal = document.getElementById('customAlert');
            modal.classList.remove('show');
            setTimeout(() => modal.style.display = 'none', 300);
        });

        async function fetchAttendanceData() {
            try {
                const response = await fetch('api_get_user_attendance_history.php');
                if (!response.ok) throw new Error('Failed to fetch history.');
                attendanceData = await response.json();
                currentPage = 1; 
                renderGrid();
              } catch (error) {
                console.error("Error fetching attendance data:", error);
                grid.innerHTML = '<p style="text-align: center; color: #9197B3;">Could not load attendance history.</p>';
              }
        }
        
        async function fetchUserStatus() {
            try {
                const response = await fetch(`api_get_status.php?t=${new Date().getTime()}`);
                if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                const newStatus = await response.json();
                const oldStatus = currentUserStatus.status;
                currentUserStatus = newStatus;
                if (currentUserStatus.status === 'absent' && oldStatus !== 'absent') {
                    await fetchAttendanceData(); 
                }
                updateDynamicElements();
            } catch (error) {
                console.error("Could not fetch user status:", error);
                toggleButton.textContent = "Error";
                toggleButton.disabled = true;
            }
        }
        
        function renderGrid() {
            if (!grid) return;
            const status = statusFilter.value;
            const order = orderFilter.value;
            const searchTerm = searchFilter.value.toLowerCase();
            let filteredData = attendanceData;

            if (searchTerm) {
                filteredData = filteredData.filter(log => {
                    const formattedDate = new Date(log.attendance_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                    return formattedDate.toLowerCase().includes(searchTerm);
                });
            }

            if (status !== 'all') {
                filteredData = filteredData.filter(log => {
                    const remark = (log.remark || '').toLowerCase().replace(/\s+/g, '-');
                    if (status === 'on-time') return remark === 'on-time' || remark === 'present';
                    return remark === status;
                });
            }
            
            filteredData.sort((a, b) => {
                const dateA = new Date(a.attendance_date);
                const dateB = new Date(b.attendance_date);
                return order === 'newest' ? dateB - dateA : dateA - dateB;
            });
        
            const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
        
            if (paginatedData.length === 0) {
                grid.innerHTML = '<p style="text-align: center; color: #9197B3;">No attendance records match your filters.</p>';
            } else {
                grid.innerHTML = paginatedData.map(log => {
                    const date = new Date(log.attendance_date + 'T00:00:00');
                    const formattedDate = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
                    const timeIn = log.time_in ? new Date(log.time_in).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '---';
                    const timeOut = log.time_out ? new Date(log.time_out).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '---';
                    const statusClass = (log.remark || 'present').toLowerCase().replace(/\s+/g, '-');
                    const rendered = log.rendered_today ? `${parseFloat(log.rendered_today).toFixed(2)} hrs` : 'N/A';
                    return `<div class="attendance-card"><div class="card-header"><div class="date">${formattedDate}</div><span class="status-label status-${statusClass}">${log.remark || 'Present'}</span></div><div class="card-body"><div class="time-log"><p>Time In</p><span>${timeIn}</span></div><div class="time-log"><p>Time Out</p><span>${timeOut}</span></div><div class="rendered-hours"><p>Rendered Today</p><span>${rendered}</span></div></div></div>`;
                }).join('');
            }
            
            renderPagination(filteredData.length);
        }
        
function renderPagination(totalItems) {
            if (!paginationContainer) return;
            const totalPages = Math.ceil(totalItems / itemsPerPage);
            paginationContainer.innerHTML = ''; // Clear previous pagination

            if (totalPages <= 1) return; // Don't render if there's only one page

            // Helper function to create a page link or button
            const createLink = (page, text, isDisabled = false, isActive = false) => {
                const link = document.createElement('a');
                link.href = '#';
                link.textContent = text;

                if (isActive) {
                    link.classList.add('active');
                }
                
                if (isDisabled) {
                    link.classList.add('disabled');
                } else {
                    link.addEventListener('click', (e) => {
                        e.preventDefault();
                        if (currentPage !== page) {
                            currentPage = page;
                            renderGrid();
                        }
                    });
                }
                paginationContainer.appendChild(link);
            };
            
            // Helper function to create ellipsis
             const createEllipsis = () => {
                const ellipsisSpan = document.createElement('span');
                ellipsisSpan.textContent = '...';
                paginationContainer.appendChild(ellipsisSpan);
            };

            // Previous Button
            createLink(currentPage - 1, 'Previous', currentPage === 1);

            // Page Number Logic
            if (totalPages <= 7) { // If 7 or fewer pages, show all numbers
                for (let i = 1; i <= totalPages; i++) {
                    createLink(i, i, false, i === currentPage);
                }
            } else { // If more than 7 pages, use ellipsis
                const pageNumbersToShow = new Set();
                pageNumbersToShow.add(1);
                pageNumbersToShow.add(totalPages);
                pageNumbersToShow.add(currentPage);
                if (currentPage > 1) pageNumbersToShow.add(currentPage - 1);
                if (currentPage < totalPages) pageNumbersToShow.add(currentPage + 1);

                const sortedPages = Array.from(pageNumbersToShow).sort((a, b) => a - b);
                
                let lastPage = 0;
                for (const page of sortedPages) {
                    if (page > lastPage + 1) {
                        createEllipsis();
                    }
                    createLink(page, page, false, page === currentPage);
                    lastPage = page;
                }
            }

            // Next Button
            createLink(currentPage + 1, 'Next', currentPage === totalPages);
        }
        
         function updateDynamicElements() {
            const now = new Date();
            const dayOfWeek = now.getDay();

             if (currentUserStatus.status === 'can_time_out') {
             toggleButton.textContent = 'Time Out';
            toggleButton.className = 'btn-toggle'; 

            const timeOutAllowedStart = new Date(currentUserStatus.timeOutAllowedStart);
            const timeOutGracePeriodEnd = new Date(currentUserStatus.timeOutGracePeriodEnd);
        
            const isTimeOutWindow = now >= timeOutAllowedStart && now <= timeOutGracePeriodEnd;
        
            toggleButton.disabled = !isTimeOutWindow;
        
            if (!toggleButton.disabled) {
            toggleButton.classList.add('time-out');
        }
        return; // Stop here, as this is the highest priority
    }

            // --- Weekend Check ---
            if (dayOfWeek === 0 || dayOfWeek === 6) {
                toggleButton.textContent = 'WEEKEND';
                toggleButton.className = 'btn-toggle';
                toggleButton.disabled = true;
                return;
            }

            // --- No Shift Check  ---
            if (currentUserStatus.status === 'no_shift_set') {
                toggleButton.disabled = true; 
                toggleButton.textContent = 'No Shift Set';
                toggleButton.className = 'btn-toggle';
                return;
            }
            
            // --- The main logic block ---
            switch (currentUserStatus.status) {
        case 'can_time_in':
            const todayStr = now.toLocaleDateString('en-CA');
            const shiftStart = new Date(`${todayStr} ${currentUserStatus.shift_start}`);
            const timeInAllowedStart = new Date(shiftStart.getTime() - 15 * 60000);
            const absentCutoff = new Date(shiftStart.getTime() + 121 * 60000);
            
            toggleButton.textContent = 'Time In';
            toggleButton.className = 'btn-toggle time-in'; 
            toggleButton.disabled = !(now >= timeInAllowedStart && now < absentCutoff);
            break;

        case 'absent':
            toggleButton.textContent = 'Absent';
            toggleButton.className = 'btn-toggle';
            toggleButton.disabled = true;
            break;
            
        case 'timed_out':
            toggleButton.textContent = 'Completed';
            toggleButton.className = 'btn-toggle';
            toggleButton.disabled = true;
            break;

        default:
            toggleButton.textContent = 'Off Hours';
            toggleButton.className = 'btn-toggle';
            toggleButton.disabled = true;
            break;
    }
}

        async function handleTimeToggle() {
            toggleButton.disabled = true;
            if (!loggedInUser || !loggedInUser.id) {
                showCustomAlert('User is not properly identified.', 'error');
                toggleButton.disabled = false; return;
            }
            let apiEndpoint = '';
            let body = {}; 
            if (currentUserStatus.status === 'can_time_in') {
                apiEndpoint = 'api_time_in.php';
            } else if (currentUserStatus.status === 'can_time_out') {
                apiEndpoint = 'api_time_out.php';
                body.attendanceId = currentUserStatus.attendanceId;
            } else {
                toggleButton.disabled = false; return;
            }
            try {
                const response = await fetch(apiEndpoint, { 
                    method: 'POST', 
                    headers: { 'Content-Type': 'application/json' }, 
                    body: JSON.stringify(body) 
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.message || 'An error occurred.');
                
                showCustomAlert(result.message, 'success');

                await loadPageDataAndInitialize();
                await fetchUserStatus();
                await fetchAttendanceData();
            } catch (error) {
                showCustomAlert(error.message, 'error');
                updateDynamicElements(); 
                fetchUserStatus();
            }
        }

        function updateClock() {
            const now = new Date();
            timeElement.textContent = now.toLocaleTimeString('en-US');
            dateElement.textContent = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
        }

        statusFilter.addEventListener('change', () => { currentPage = 1; renderGrid(); });
        orderFilter.addEventListener('change', () => { currentPage = 1; renderGrid(); });
        searchFilter.addEventListener('input', () => { currentPage = 1; renderGrid(); });
        toggleButton.addEventListener('click', handleTimeToggle);
        
        fetchAttendanceData();
        fetchUserStatus();
        updateClock();
        setInterval(updateClock, 1000);
        setInterval(fetchUserStatus, 30000);
    }

    // --- 3. UNIVERSAL UI & SESSION MANAGEMENT ---
    async function pingActivity() {
        if (!loggedInUser) return; 
        try {
            await fetch('api_ping.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: loggedInUser.id })
            });
        } catch (error) {
            console.error('Ping failed:', error);
        }
    }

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

    const currentPage = window.location.pathname.split("/").pop();
    const sidebarLinks = document.querySelectorAll('.sidebar-links a');
    sidebarLinks.forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    loadPageDataAndInitialize();
    setTimeout(() => {
        pingActivity();
        setInterval(pingActivity, 60000);
    }, 1000);
});