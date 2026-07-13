$(document).ready(function() {
    // Make jsPDF globally available from the window object for easy access
    const { jsPDF } = window.jspdf;

    // =======================================================
    // --- UTILITY & UI FUNCTIONS ---
    // =======================================================

    /**
     * Updates the digital clock element on the page with the current date and time.
     */
    function updateClock() {
        const clock = document.getElementById('currentDateTime');
        if (clock) {
            clock.textContent = new Date().toLocaleString('en-US', { dateStyle: 'full', timeStyle: 'medium' });
        }
    }

    // Initialize the clock immediately and then set it to update every second.
    updateClock();
    setInterval(updateClock, 1000);

    /**
     * Populates the header user profile with the logged-in user's data from localStorage.
     * It uses the user's profile picture if available, otherwise falls back to their initials.
     */
    function populateHeaderProfile() {
        const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));
        if (!loggedInUser) return; // Exit if no user data is found

        const userAvatarDiv = document.querySelector('.user-profile .user-avatar');
        if (!userAvatarDiv) return;

        // Check for a profile picture path
        if (loggedInUser.picture_path && loggedInUser.picture_path.trim() !== '') {
            userAvatarDiv.innerHTML = `<img src="${loggedInUser.picture_path}" alt="Profile">`;
        } else {
            // Fallback to initials if no picture is available
            const nameParts = loggedInUser.full_name.split(' ');
            const initials = (nameParts.length > 1) ? nameParts[0][0] + nameParts[nameParts.length - 1][0] : nameParts[0][0];
            userAvatarDiv.textContent = initials.toUpperCase();
        }
    }
 
    /**
     * Sends a "ping" to the server to update the user's `last_activity` timestamp.
     * This helps in tracking which users are currently active.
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

    // --- UI Event Listeners (Dropdown, Logout) ---
    const userProfile = document.querySelector('.user-profile');
    const userDropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');

    // Toggle the user dropdown menu on click
    if (userProfile) {
        userProfile.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent the click from closing the menu immediately
            userDropdown?.classList.toggle('show');
        });
    }

    // Close the dropdown if the user clicks anywhere else on the page
    document.addEventListener('click', () => {
        userDropdown?.classList.remove('show');
    });

    // Handle the logout process
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            const userToLogOut = JSON.parse(localStorage.getItem('loggedInUser'));
            if (userToLogOut) {
                try {
                    // Notify the server that the user is logging out to update their status
                    await fetch('api_logout.php', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ userId: userToLogOut.id })
                    });
                } catch (error) { console.error("Logout API call failed:", error); }
            }
            // Clear all local storage and redirect to the sign-in page
            localStorage.clear();
            window.location.href = 'signin.html';
        });
    }

    // --- Sidebar Active Link Highlighting ---
    const currentPage = window.location.pathname.split("/").pop(); // Gets the current HTML file name
    const sidebarLinks = document.querySelectorAll('.sidebar-links a');
    sidebarLinks.forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active'); // Add 'active' class to the matching link
        }
    });

    const sidebar = document.querySelector('.sidebar');
        if (sidebar) {
        // Listen for the end of the sidebar's transition (expand or collapse)
        sidebar.addEventListener('transitionend', function() {
        console.log('Sidebar transition ended, adjusting table.');
        // This command tells the DataTable to recalculate column widths
        userTable.columns.adjust().draw();
         });
    }

    /**
     * Displays a toast notification message for a few seconds.
     * @param {string} message - The message to display in the toast.
     */
    function showToast(message) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000); // Hide the toast after 3 seconds
    }


    // =======================================================
    // --- DATATABLES INITIALIZATION ---
    // =======================================================
    
    // Initialize the DataTables plugin on the users table
    const userTable = $('#usersTable').DataTable({
        "ajax": {
            "url": "api_get_online_users.php", // API endpoint to fetch user data
            "dataSrc": "data" // The key in the JSON response that holds the array of user data
        },
        "columns": [
            // Define the columns and which data property they should display
            { "data": "User", "orderable": false }, // User column (with profile pic), sorting disabled
            { "data": "Role" },                     // Role column
            { "data": "Status" },                   // Status column
            { "data": "Last Activity" }             // Last Activity column
        ],
        // Customize DataTables features and appearance
         "order": [[ 2, "desc" ]],      // Default sort: Column index 2 (Status) descending
        "paging": true,         // CHANGED: Disable pagination
        "pagingType": "simple_numbers", // Use simple numbered pagination controls
        "searching": true,      // Enable the built-in search/filter functionality
        "info": true,           // CHANGED: Hide the "Showing X to Y of Z entries" text, as it's not relevant
        "lengthChange": false,   // Hide the "Show X entries" dropdown
        // Define the layout of the table controls (table only)
       "dom": 't<"pagination-wrapper"<"entries-info"i><"pagination-buttons"p>>', // CHANGED: Show only the table itself (t)
        // Customize the text displayed by DataTables
        "language": {
            "infoEmpty": "No users found"
        }
    });

    // =======================================================
    // --- CUSTOM CONTROLS & EVENT HANDLERS ---
    // =======================================================

    // Link the custom search input to the DataTables search functionality
    $('#userSearch').on('keyup', function(){
        userTable.search(this.value).draw();
    });

    // Link the custom status filter to filter the 'Status' column (index 2)
    $('#statusFilter').on('change', function(){
        userTable.column(2).search(this.value).draw();
    });
    
    // Link the custom role filter to filter the 'Role' column (index 1)
    $('#roleFilter').on('change', function(){
        userTable.column(1).search(this.value).draw();
    });

    // Set an interval to automatically refresh the table data every 30 seconds
    setInterval(function() {
        userTable.ajax.reload(null, false); // `false` prevents resetting the current page
        console.log("Reloading user data at " + new Date().toLocaleTimeString());
    }, 30000);

    /**
     * Helper function to strip HTML tags from a string, used for clean data export.
     * @param {string} html - The HTML string to clean.
     * @returns {string} The plain text content.
     */
    function cleanHtml(html) {
        return $('<div>').html(html).text().trim();
    }

    // --- EXPORT BUTTONS ---

    // 1. COPY to Clipboard
    $('#copyBtn').on('click', function() {
        let tableData = 'User\tRole\tStatus\tLast Activity\n'; // TSV header
        // Get data from the currently filtered/searched rows
        userTable.rows({ search: 'applied' }).data().each(function(rowData) {
            let rowText = [
                cleanHtml(rowData.User),
                cleanHtml(rowData.Role),
                cleanHtml(rowData.Status),
                rowData['Last Activity'] // Use bracket notation for keys with spaces
            ].join('\t'); // Use tabs as separators
            tableData += rowText + '\n';
        });

        navigator.clipboard.writeText(tableData).then(() => {
            showToast('Table data copied to clipboard!');
        }).catch(err => console.error('Failed to copy text: ', err));
    });

    // 2. EXPORT to CSV
    $('#excelBtn').on('click', function() {
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "User,Role,Status,Last Activity\n";
        
        userTable.rows({ search: 'applied' }).data().each(function(rowData) {
            // Enclose each field in quotes to handle commas within the data
            let user = `"${cleanHtml(rowData.User)}"`;
            let role = `"${cleanHtml(rowData.Role)}"`;
            let status = `"${cleanHtml(rowData.Status)}"`;
            let activity = `"${rowData['Last Activity']}"`;
            csvContent += [user, role, status, activity].join(',') + "\r\n";
        });

        // Create a temporary link to trigger the CSV download
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "active_users.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Exporting to CSV!');
    });

    // 3. EXPORT to PDF
    $('#pdfBtn').on('click', function() {
        const doc = new jsPDF();
        
        // Use the autoTable plugin to generate a PDF from the HTML table
        doc.autoTable({
            html: '#usersTable',
            headStyles: { fillColor: [2, 29, 68] }, // Sets header background color
            // This function runs for each cell and cleans up HTML content before printing
            didParseCell: function (data) {
                if (data.row.section === 'body') {
                    data.cell.text = data.cell.raw.innerText.trim();
                }
            }
        });

        doc.save('active_users.pdf');
        showToast('Exporting to PDF!');
    });
    
    // --- INITIALIZATION CALLS ---
    populateHeaderProfile();
    pingActivity(); // Send an initial ping on page load
    setInterval(pingActivity, 60000); // Continue to ping every 60 seconds
});