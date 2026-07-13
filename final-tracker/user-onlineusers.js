$(document).ready(function() {
    const { jsPDF } = window.jspdf;

    // =======================================================
    // --- UNIVERSAL UTILITY & UI FUNCTIONS ---
    // =======================================================

     async function loadAndPopulateHeaderProfile() {
        try {
            const response = await fetch(`api_get_user_stats.php?t=${new Date().getTime()}`); // Use the API we fixed
            if (!response.ok) throw new Error('Could not fetch user profile.');

            const result = await response.json();
            if (result.success && result.data) {
                const freshUserData = result.data; // This has fresh fullName, picturePath, etc.

                const userAvatarDiv = document.getElementById('userAvatar');
                const userNameElem = document.getElementById('userName');
                const userRoleElem = document.getElementById('userRole');

                if (!userAvatarDiv || !userNameElem || !userRoleElem) return;

                // Use the fresh data to populate the header
                userNameElem.textContent = freshUserData.fullName;
                userRoleElem.textContent = freshUserData.role.charAt(0).toUpperCase() + freshUserData.role.slice(1);

                if (freshUserData.picturePath && freshUserData.picturePath.trim() !== '') {
                    userAvatarDiv.innerHTML = `<img src="${freshUserData.picturePath}" alt="Profile">`;
                } else {
                    const nameParts = freshUserData.fullName.split(' ');
                    const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : freshUserData.fullName[0];
                    userAvatarDiv.textContent = initials.toUpperCase();
                }
            }
        } catch (error) {
            console.error("Failed to load header profile:", error);
        }
    }

    function showToast(message) {
        const toast = document.getElementById('toast');
        if (toast) {
            toast.textContent = message;
            toast.classList.add('show');
            setTimeout(() => {
                toast.classList.remove('show');
            }, 3000);
        }
    }

    async function pingActivity() {
        const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));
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
    
    // --- Helper function for cleaning HTML for exports ---
    function cleanHtml(html) {
        return $('<div>').html(html).text().trim();
    }

    // =======================================================
    // --- DATATABLES & PAGE LOGIC ---
    // =======================================================

    // Fetch all user data once, then initialize both tables
    $.ajax({
        url: `api_get_all_users.php?t=${new Date().getTime()}`,
        success: function(json) {
            const allUsers = json.data || [];

            const interns = allUsers.filter(user => user.rawRole === 'intern');
            const staff = allUsers.filter(user => user.rawRole === 'staff' || user.rawRole === 'admin');
            
            const companies = [...new Set(interns.map(item => item.Company).filter(c => c))];
            const companyFilter = $('#companyFilterInterns');
            companies.forEach(company => {
             // --- highlight-start ---
            // THIS IS THE CORRECTED CODE
            // We use jQuery to decode any HTML entities in the text before displaying it.
            const decodedText = $('<div>').html(company).text();
            companyFilter.append($('<option>', { value: company, text: decodedText }));
            // --- highlight-end ---
            });
            // --- Initialize Interns Table ---
            const internsTable = $('#internsTable').DataTable({
                data: interns,
                columns: [ { data: "Profile" }, { data: "Name", visible: false }, { data: "Status" }, { data: "Company" }, { data: "LastActivity" } ],
                paging: true, searching: true, info: true, pageLength: 4,
                dom: 't<"pagination-wrapper"<"entries-info"i><"pagination-buttons"p>>',
                language: { info: "Showing _START_ to _END_ of _TOTAL_ entries", paginate: { previous: "Previous", next: "Next" } }
            });

            // --- Initialize Staff Table ---
            const staffTable = $('#staffTable').DataTable({
                data: staff,
                columns: [ { data: "Profile" }, { data: "Name", visible: false }, { data: "Role" }, { data: "Status" }, { data: "LastActivity" } ],
                paging: true, searching: true, info: true, pageLength: 4,
                dom: 't<"pagination-wrapper"<"entries-info"i><"pagination-buttons"p>>',
                language: { info: "Showing _START_ to _END_ of _TOTAL_ entries", paginate: { previous: "Previous", next: "Next" } }
            });

            // =======================================================
            // --- CUSTOM FILTER & EXPORT EVENT LISTENERS ---
            // =======================================================
            
            // --- Interns Controls ---
            $('#searchInterns').on('keyup', function() { internsTable.search(this.value).draw(); });
            $('#statusFilterInterns').on('change', function() { internsTable.column(2).search(this.value).draw(); });
            $('#companyFilterInterns').on('change', function() { internsTable.column(3).search(this.value).draw(); });
            
            // --- Staff Controls ---
            $('#searchStaff').on('keyup', function() { staffTable.search(this.value).draw(); });
            $('#statusFilterStaff').on('change', function() { staffTable.column(3).search(this.value).draw(); });
            $('#roleFilterStaff').on('change', function() { staffTable.column(2).search(this.value).draw(); });


            // --- REUSABLE EXPORT FUNCTIONS ---
            function copyToClipboard(table, headers) {
                const data = table.rows({ search: 'applied' }).data().toArray();
                const headerText = headers.map(h => h.title).join('\t');
                const rowsText = data.map(row => 
                    headers.map(h => cleanHtml(row[h.data])).join('\t')
                ).join('\n');

                navigator.clipboard.writeText(headerText + '\n' + rowsText).then(() => {
                    showToast('Table data copied to clipboard!');
                });
            }

            function exportToCSV(table, headers, filename) {
                const data = table.rows({ search: 'applied' }).data().toArray();
                const headerText = headers.map(h => `"${h.title}"`).join(',');
                const rowsText = data.map(row => 
                    headers.map(h => `"${cleanHtml(row[h.data])}"`).join(',')
                ).join('\r\n');

                const csvContent = "data:text/csv;charset=utf-8," + headerText + '\r\n' + rowsText;
                const encodedUri = encodeURI(csvContent);
                const link = document.createElement("a");
                link.setAttribute("href", encodedUri);
                link.setAttribute("download", `${filename}.csv`);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                showToast(`Exporting ${filename} to CSV!`);
            }
            
            function exportToPDF(table, headers, filename) {
                const doc = new jsPDF();
                const tableData = table.rows({ search: 'applied' }).data().toArray().map(row => {
                    return headers.map(header => cleanHtml(row[header.data]));
                });
                doc.autoTable({
                    head: [headers.map(h => h.title)],
                    body: tableData,
                    headStyles: { fillColor: [2, 29, 68] },
                });
                doc.save(`${filename}.pdf`);
                showToast(`Exporting ${filename} to PDF!`);
            }

            // --- Define Headers for Export ---
            const internHeaders = [
                { data: 'Name', title: 'Name' }, { data: 'Status', title: 'Status' }, { data: 'Company', title: 'Company' }, { data: 'LastActivity', title: 'Last Activity' }
            ];
            const staffHeaders = [
                { data: 'Name', title: 'Name' }, { data: 'Role', title: 'Role' }, { data: 'Status', title: 'Status' }, { data: 'LastActivity', title: 'Last Activity' }
            ];

            // --- Attach Event Listeners for Export Buttons ---
            $('#copyInternsBtn').on('click', () => copyToClipboard(internsTable, internHeaders));
            $('#excelInternsBtn').on('click', () => exportToCSV(internsTable, internHeaders, 'active_interns'));
            $('#pdfInternsBtn').on('click', () => exportToPDF(internsTable, internHeaders, 'active_interns'));

            $('#copyStaffBtn').on('click', () => copyToClipboard(staffTable, staffHeaders));
            $('#excelStaffBtn').on('click', () => exportToCSV(staffTable, staffHeaders, 'active_staff'));
            $('#pdfStaffBtn').on('click', () => exportToPDF(staffTable, staffHeaders, 'active_staff'));

        },
        error: function() {
            console.error("Failed to load user data from the server.");
            $('#internsTable tbody').html('<tr><td colspan="5">Could not load data from server.</td></tr>');
            $('#staffTable tbody').html('<tr><td colspan="5">Could not load data from server.</td></tr>');
        }
    });

    // =======================================================
    // --- UI & SESSION MANAGEMENT ---
    // =======================================================
    const userProfile = document.querySelector('.user-profile');
    const userDropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');
    if (userProfile) { userProfile.addEventListener('click', (e) => { e.stopPropagation(); userDropdown?.classList.toggle('show'); }); }
    document.addEventListener('click', () => { userDropdown?.classList.remove('show'); });
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            const userToLogOut = JSON.parse(localStorage.getItem('loggedInUser'));
            if (userToLogOut) {
                try {
                    await fetch('api_logout.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: userToLogOut.id }) });
                } catch (error) { console.error("Logout API call failed:", error); }
            }
            localStorage.clear();
            window.location.href = 'signin.html';
        });
    }

    const currentPage = window.location.pathname.split("/").pop();
    const sidebarLinks = document.querySelectorAll('.sidebar-links a');
    sidebarLinks.forEach(link => { if (link.getAttribute('href') === currentPage) { link.classList.add('active'); } });

    // --- INITIAL PAGE LOAD & INTERVALS ---
    loadAndPopulateHeaderProfile();
    pingActivity();
    setInterval(pingActivity, 60000);
});