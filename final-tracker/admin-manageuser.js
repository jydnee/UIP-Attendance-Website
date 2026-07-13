document.addEventListener('DOMContentLoaded', () => {
    let loggedInUser = null; // A global variable to hold the fetched user data.

    // =================================================================
    // ########## SECTION 1: COMMON/SHARED PAGE COMPONENTS ##########
    // (This section handles the header, sidebar, and logout functionality)
    // =================================================================

    /**
     * Fetches the logged-in user's profile data from the server.
     * This ensures the header information is always up-to-date.
     */
    async function fetchAndPopulateHeader() {
        try {
            const response = await fetch('api_get_profile.php');
            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                    window.location.href = 'signin.html'; // Redirect if not authorized
                }
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            const result = await response.json();
            if (result.success) {
                loggedInUser = result.data; // Store the fresh data globally
                localStorage.setItem('loggedInUser', JSON.stringify(loggedInUser)); // Update localStorage
                populateHeaderUI(loggedInUser); // Update the visual elements
            } else {
                throw new Error(result.message || "Failed to get profile data.");
            }
        } catch (error) {
            console.error("Could not load profile data:", error);
        }
    }

    /**
     * Updates the header UI elements (avatar, name, role) with the provided user data.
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
     * Sends a periodic "ping" to the server to update the user's last activity time.
     */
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

    // --- Setup Common UI Event Listeners (Dropdown, Logout, Sidebar) ---
    function setupCommonEventListeners() {
        const userProfileBtn = document.getElementById('profileBtn');
        const userDropdown = document.getElementById('userDropdown');
        const logoutBtn = document.getElementById('logoutBtn');

        if (userProfileBtn) {
            userProfileBtn.addEventListener('click', (e) => {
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
                        await fetch('api_logout.php');
                    } catch (error) { console.error("Logout API call failed:", error); }
                }
                localStorage.clear();
                window.location.href = 'signin.html';
            });
        }

        const currentPage = window.location.pathname.split("/").pop();
        document.querySelectorAll('.sidebar-links a').forEach(link => {
            if (link.getAttribute('href') === currentPage) {
                link.classList.add('active');
            }
        });
    }


    // =====================================================================
    // ########## SECTION 2: MANAGE USERS PAGE-SPECIFIC LOGIC ##########
    // (This section handles the tables, filters, and modals on this page)
    // =====================================================================

    const state = {
        interns: [],
        attendance: [],
        penalties: [],
        offboarding: [],
        pending: [],
        filtered: { interns: [], attendance: [], penalties: [], offboarding: [], pending: [] }
    };
    const rowsPerPage = 10;

    // =======================================================
    // === API DATA FETCHING ===
    // =======================================================
    async function fetchData() {
        try {
            const responses = await Promise.all([
                fetch('api_get_user.php'),
                fetch('api_get_attendance.php'),
                fetch('api_get_offboarding_requests.php'),
                fetch('api_get_pending_changes.php')
            ]);

            for (const res of responses) {
                if (!res.ok) throw new Error(`Failed to fetch: ${res.url} (${res.status})`);
            }

            const [interns, attendance, offboarding, pending] = await Promise.all(responses.map(res => res.json()));

            state.interns = interns;
            state.attendance = attendance;
            
            state.penalties = attendance.filter(log => {
                const remark = log.remark || ''; 
                return remark.toLowerCase().includes('late');
            });

            state.offboarding = offboarding;
            state.pending = pending;

            refreshAllData();
        } catch (error) {
            console.error("Failed to fetch initial data:", error);
            alert("Failed to load page data. Please check the console and refresh.");
        }
    }

    // =======================================================
    // === TABLE RENDERING, FILTERING, & PAGINATION ===
    // =======================================================
    function refreshAllData() {
        ['interns', 'offboarding', 'attendance', 'penalties', 'pending'].forEach(type => {
            filterAndRender(type, 1);
        });
    }

    function filterAndRender(type, page = 1) {
        let filtered = state[type] || [];
        const searchInput = document.getElementById(`${type}Search`);
        const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';

        if (searchTerm) {
            filtered = filtered.filter(item =>
                Object.values(item).some(val =>
                    String(val).toLowerCase().includes(searchTerm)
                )
            );
        }

        if (type === 'interns') {
            const statusFilter = document.getElementById('internsStatusFilter');
            const selectedStatus = statusFilter ? statusFilter.value : 'all';
            if (selectedStatus !== 'all') {
                filtered = filtered.filter(intern => intern.status && intern.status.toLowerCase() === selectedStatus.toLowerCase());
            }
        }

        state.filtered[type] = filtered;
        renderTable(type, page);
    }

    function renderTable(type, page) {
        const tableBody = document.getElementById(`${type}Body`);
        if (!tableBody) return;

        const data = state.filtered[type];
        const renderer = window[`render${capitalize(type)}Row`];

        if (!data || data.length === 0) {
            const columnCount = tableBody.parentElement.querySelector('thead tr').childElementCount;
            tableBody.innerHTML = `<tr><td colspan="${columnCount}" style="text-align: center; color: #999; padding: 20px;">No entries found.</td></tr>`;
        } else {
            tableBody.innerHTML = data.slice((page - 1) * rowsPerPage, page * rowsPerPage).map(renderer).join('');
        }

        updatePaginationControls(type, data.length, page);
    }

    function updatePaginationControls(type, totalItems, currentPage) {
        const paginationContainer = document.getElementById(`${type}Pagination`);
        if (!paginationContainer) return;

        const totalPages = Math.ceil(totalItems / rowsPerPage);
        const start = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
        const end = Math.min(currentPage * rowsPerPage, totalItems);
        const info = `<div class="entries-info">Showing ${start} to ${end} of ${totalItems} entries</div>`;

        let buttons = '';
        const maxVisibleButtons = 5; 

        if (totalPages > 1) {
            buttons += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}"><a href="#" onclick="event.preventDefault(); handlePaginationClick('${type}', ${currentPage - 1})">Prev</a></li>`;

            if (totalPages <= maxVisibleButtons) {
                for (let i = 1; i <= totalPages; i++) {
                    buttons += `<li class="page-item ${currentPage === i ? 'active' : ''}"><a href="#" onclick="event.preventDefault(); handlePaginationClick('${type}', ${i})">${i}</a></li>`;
                }
            } else {
                let startPage = Math.max(1, currentPage - 2);
                let endPage = Math.min(totalPages, currentPage + 2);

                if (currentPage < 3) {
                    endPage = maxVisibleButtons;
                    startPage = 1;
                } else if (currentPage > totalPages - 2) {
                    startPage = totalPages - maxVisibleButtons + 1;
                    endPage = totalPages;
                }

                if (startPage > 1) {
                    buttons += `<li class="page-item"><a href="#" onclick="event.preventDefault(); handlePaginationClick('${type}', 1)">1</a></li>`;
                    if (startPage > 2) {
                        buttons += `<li class="page-item disabled"><a href="#">...</a></li>`;
                    }
                }

                for (let i = startPage; i <= endPage; i++) {
                    buttons += `<li class="page-item ${currentPage === i ? 'active' : ''}"><a href="#" onclick="event.preventDefault(); handlePaginationClick('${type}', ${i})">${i}</a></li>`;
                }

                if (endPage < totalPages) {
                    if (endPage < totalPages - 1) {
                        buttons += `<li class="page-item disabled"><a href="#">...</a></li>`;
                    }
                    buttons += `<li class="page-item"><a href="#" onclick="event.preventDefault(); handlePaginationClick('${type}', ${totalPages})">${totalPages}</a></li>`;
                }
            }
            buttons += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}"><a href="#" onclick="event.preventDefault(); handlePaginationClick('${type}', ${currentPage + 1})">Next</a></li>`;
        }

        paginationContainer.innerHTML = `${info}<ul class="pagination-buttons">${buttons}</ul>`;
    }


    window.handlePaginationClick = (type, page) => renderTable(type, page);

    // =======================================================
    // === ROW RENDERER FUNCTIONS ===
    // =======================================================
    function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

    window.renderPendingRow = function(request) {
        const dateSubmitted = request.date_submitted ? new Date(request.date_submitted).toLocaleDateString() : 'N/A';
        return `<tr>
            <td>${request.full_name || 'N/A'}</td>
            <td>${request.changes_summary || 'No details'}</td>
            <td>${dateSubmitted}</td>
            <td class="action-buttons">
                <button class="btn-approve" onclick="handleProfileChange(${request.id}, 'approve')"><span class="material-symbols-outlined">check_circle</span> Approve</button>
                <button class="btn-decline" onclick="handleProfileChange(${request.id}, 'decline')"><span class="material-symbols-outlined">cancel</span> Decline</button>
            </td>
        </tr>`;
    };

    window.renderInternsRow = function(intern) {
        const statusValue = (intern.status || 'N/A').toLowerCase().trim();
        const statusClass = `status-${statusValue.replace(/\s+/g, '-')}`;
        const statusText = intern.status || 'N/A';
        let actions = `<button onclick="openModal('viewInternModal', ${intern.id})"><span class="material-symbols-outlined">visibility</span> View</button>
                       <button onclick="openModal('statusModal', ${intern.id})"><span class="material-symbols-outlined">edit</span> Change Status</button>`;
        if ((intern.status || '').toLowerCase() === 'offboarded') {
            actions += `<a href="generate_certificate.php?intern_id=${intern.id}" target="_blank" class="export-btn" style="text-decoration: none; margin-left: 8px;"><span class="material-symbols-outlined">workspace_premium</span> Certificate</a>`;
        }
        return `<tr>
                    <td>${intern.name || 'N/A'}</td>
                    <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                    <td class="action-buttons">${actions}</td>
                </tr>`;
    };

    window.renderOffboardingRow = function(request) {
        const actionButton = `<button onclick="openModal('offboardingModal', ${request.id})"><span class="material-symbols-outlined">visibility</span> View Request</button>`;
        return `<tr>
                    <td>${request.name}</td>
                    <td>${request.reason_for_leaving}</td>
                    <td>${request.date_requested}</td>
                    <td class="action-buttons">${actionButton}</td>
                </tr>`;
    };
    
    window.renderAttendanceRow = function(log) {
        const renderedHours = log.rendered_today ? parseFloat(log.rendered_today).toFixed(2) : '0.00';
    
        const formatTime = (dateTimeString) => {
            if (!dateTimeString) return 'N/A'; 
            
            try {
                const date = new Date(dateTimeString);
                if (isNaN(date.getTime())) {
                    return 'N/A'; 
                }
                return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
            } catch (e) {
                return dateTimeString;
            }
        };
    
        return `<tr>
                    <td>${log.name || 'N/A'}</td>
                    <td>${log.date || 'N/A'}</td>
                    <td>${formatTime(log.time_in)}</td>
                    <td>${formatTime(log.time_out)}</td>
                    <td>${renderedHours}</td>
                </tr>`;
    };

    // --- SIMPLIFIED FUNCTION ---
    window.renderPenaltiesRow = function(log) {
    const name = log.name || 'N/A';
    // Get hours and format them, defaulting to '0.00'
    const hours = log.rendered_today ? parseFloat(log.rendered_today).toFixed(2) : '0.00';
    
    // --- CHANGE IS HERE ---
    // No more calculation! Just display the value from the database.
    const deducted = log.deducted_hours ? parseFloat(log.deducted_hours).toFixed(2) : '0.00';
    // --- END OF CHANGE ---

    const type = log.remark || 'N/A';
    const date = log.date || 'N/A';

    return `<tr>
                <td>${name}</td>
                <td>${hours}</td>
                <td>${deducted}</td>
                <td>${type}</td>
                <td>${date}</td>
            </tr>`;
};

    // =======================================================
    // === ACTION HANDLERS & MODAL LOGIC ===
    // =======================================================

    window.showNotificationModal = function(title, message) {
        const notificationModal = document.getElementById('notificationModal');
        const notificationTitle = document.getElementById('notificationTitle');
        const notificationMessage = document.getElementById('notificationMessage');
        const notificationOkBtn = document.getElementById('notificationOkBtn');

        if (notificationTitle) notificationTitle.textContent = title;
        if (notificationMessage) notificationMessage.textContent = message;

        if (notificationOkBtn) {
            notificationOkBtn.onclick = () => {
                closeModal('notificationModal');
            };
        }

        notificationModal.classList.add('show');
    };

    window.handleProfileChange = async function(internId, action) {
        const confirmed = await showConfirmationModal(
            `Confirm ${capitalize(action)}`,
            `Are you sure you want to ${action} the profile changes for this intern?`
        );

        if (!confirmed) return;

        try {
            const response = await fetch('api_handle_profile_change.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ intern_id: internId, action: action })
            });
            const result = await response.json();
            if (response.ok && result.success) {
                showNotificationModal('Success', result.message);
                fetchData();
            } else {
                throw new Error(result.error || 'An unknown error occurred.');
            }
        } catch (error) {
            showNotificationModal('Error', 'Error: ' + error.message);
        }
    };

    async function handleOffboardingAction(isApproved) {
        const requestId = document.getElementById('offboardingRequestId').value;
        const internId = document.getElementById('offboardingInternId').value;
        const action = isApproved ? 'approve' : 'decline';
        
        closeModal('offboardingModal');

        const confirmed = await showConfirmationModal(
            `Confirm ${capitalize(action)}`,
            `Are you sure you want to ${action} this off-boarding request?`
        );

        if (!confirmed) return;

        try {
            const response = await fetch('api_handle_offboarding_request.php', { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify({ request_id: requestId, intern_id: internId, action: action }) 
            });
            const result = await response.json();
            if (response.ok && result.success) {
                showNotificationModal('Success', result.message);
                fetchData();
            } else { 
                throw new Error(result.error || 'An unknown error occurred.'); 
            }
        } catch (error) {
            showNotificationModal('Error', 'Error: ' + error.message);
        }
    }

    window.saveStatus = async function(event) {
        event.preventDefault();
        const id = document.getElementById('internId').value;
        const status = document.getElementById('internStatus').value;
        try {
            const response = await fetch('api_update_intern_status.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: parseInt(id), status: status }) });
            const result = await response.json();
            if (response.ok && result.success) {
                closeModal('statusModal');
                showNotificationModal('Success', result.message);
                fetchData();
            } else {
                throw new Error(result.error || 'Failed to update status.');
            }
        } catch (error) {
            closeModal('statusModal');
            showNotificationModal('Error', 'Error: ' + error.message);
        }
    };

    window.openModal = function(modalId, recordId = null) {
        const modal = document.getElementById(modalId);
        if (!modal) return;
        if (recordId) {
            if (modalId === 'statusModal') {
                const intern = state.interns.find(i => i.id == recordId);
                if (intern) {
                    document.getElementById('internNameStatus').textContent = intern.name;
                    document.getElementById('internStatus').value = intern.status;
                    document.getElementById('internId').value = intern.id;
                }
            } else if (modalId === 'viewInternModal') {
                const intern = state.interns.find(i => i.id == recordId);
                if (intern) {
                    document.getElementById('viewInternName').textContent = intern.name;
                    document.getElementById('viewInternStatus').textContent = intern.status;
                    const totalHours = state.attendance.filter(log => log.name === intern.name).reduce((sum, log) => {
                        if (!log.time_in || !log.time_out) return sum;
                        const hours = (new Date(`1970-01-01T${log.time_out}`) - new Date(`1970-01-01T${log.time_in}`)) / 3600000;
                        return sum + (hours > 0 ? hours : 0);
                    }, 0);
                    document.getElementById('viewInternHours').textContent = totalHours.toFixed(2) + ' hours';
                }
            } else if (modalId === 'offboardingModal') {
                const request = state.offboarding.find(r => r.id == recordId);
                if (request) {
                    document.getElementById('offboardingInternName').textContent = request.name;
                    document.getElementById('offboardingReason').textContent = request.reason_for_leaving;
                    document.getElementById('offboardingRequestId').value = request.id;
                    document.getElementById('offboardingInternId').value = request.intern_id;
                    document.getElementById('offboardingApproveBtn').onclick = () => handleOffboardingAction(true);
                    document.getElementById('offboardingDeclineBtn').onclick = () => handleOffboardingAction(false);
                }
            }
        }
        modal.classList.add('show');
    };

    window.closeModal = function(modalId) { document.getElementById(modalId).classList.remove('show'); };

    function showConfirmationModal(title, message) {
        return new Promise((resolve) => {
            const modal = document.getElementById('confirmModal');
            const titleElem = document.getElementById('confirmTitle');
            const msgElem = document.getElementById('confirmMessage');
            const okBtn = document.getElementById('confirmOkBtn');
            const cancelBtn = document.getElementById('confirmCancelBtn');

            titleElem.textContent = title;
            msgElem.textContent = message;

            const cleanup = () => {
                okBtn.replaceWith(okBtn.cloneNode(true));
                cancelBtn.replaceWith(cancelBtn.cloneNode(true));
                modal.classList.remove('show');
            };

            document.getElementById('confirmOkBtn').onclick = () => {
                cleanup();
                resolve(true);
            };
            document.getElementById('confirmCancelBtn').onclick = () => {
                cleanup();
                resolve(false);
            };
            
            modal.classList.add('show');
        });
    }

    // =======================================================
    // === PAGE-SPECIFIC EVENT LISTENERS ===
    // =======================================================
    function setupPageSpecificEventListeners() {
        const internsStatusFilter = document.getElementById('internsStatusFilter');
        const internsSearch = document.getElementById('internsSearch');
        const offboardingSearch = document.getElementById('offboardingSearch');
        const attendanceSearch = document.getElementById('attendanceSearch');
        const penaltiesSearch = document.getElementById('penaltiesSearch');
        const pendingSearch = document.getElementById('pendingSearch');

        if (internsStatusFilter) {
            internsStatusFilter.addEventListener('input', () => filterAndRender('interns', 1));
        }
        if (internsSearch) {
            internsSearch.addEventListener('input', () => filterAndRender('interns', 1));
        }
        if (offboardingSearch) {
            offboardingSearch.addEventListener('input', () => filterAndRender('offboarding', 1));
        }
        if (attendanceSearch) {
            attendanceSearch.addEventListener('input', () => filterAndRender('attendance', 1));
        }
        if (penaltiesSearch) {
            penaltiesSearch.addEventListener('input', () => filterAndRender('penalties', 1));
        }
        if (pendingSearch) {
            pendingSearch.addEventListener('input', () => filterAndRender('pending', 1));
        }
    }

    // =======================================================
    // ########## SECTION 3: INITIAL PAGE LOAD ##########
    // (This section starts everything)
    // =======================================================

    // --- Main Initialization Function ---
    async function initializePage() {
        await fetchAndPopulateHeader();
        setupCommonEventListeners();
        if (loggedInUser) {
            await fetchData();
            setupPageSpecificEventListeners();
            pingActivity();
            setInterval(pingActivity, 60000);
        }
    }

    initializePage();
});