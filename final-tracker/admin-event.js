document.addEventListener('DOMContentLoaded', () => {
let loggedInUser = null; // A global variable to hold the fetched user data.
/**
     * Populates the header user profile section using data from localStorage.
     * Displays the user's profile picture or their initials as a fallback.
     */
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

        const userAvatarDiv = document.querySelector('.user-profile .user-avatar'); // Ginawang mas specific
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
     * Sends an activity ping to the server to keep the user's session active
     * and update their 'last_activity' timestamp.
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

    // Toggle dropdown visibility
    if (userProfile) {
        userProfile.addEventListener('click', (e) => {
            e.stopPropagation();
            userDropdown?.classList.toggle('show');
        });
    }
    // Close dropdown if clicking outside
    document.addEventListener('click', () => {
        userDropdown?.classList.remove('show');
    });

    // Handle user logout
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
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // =======================================================
    // --- EVENT/ANNOUNCEMENT LOGIC ---
    // =======================================================
    const eventForm = document.getElementById('eventForm');
    const eventsList = document.getElementById('eventsList');
    
/**
 * Renders a list of events/announcements into the eventsList container.
 * Includes the interest count and admin action buttons.
 * @param {Array} events - An array of event objects to render.
 */
const renderEvents = (events) => {
    if (!eventsList) return;
    eventsList.innerHTML = ''; // Clear previous content

    if (events.length === 0) {
        eventsList.innerHTML = '<p>No events found.</p>';
        return;
    }
    
    // Sort events by date, showing the newest first
    events.sort((a, b) => new Date(b.event_date) - new Date(a.event_date));
    
    events.forEach(event => {
        const item = document.createElement('div');
        item.className = 'event-item'; // Siguraduhing may style ka para dito sa CSS
        
        const imageHtml = event.image_path 
            ? `<img src="${event.image_path}" alt="${event.title}" class="event-item-image">` 
            : '';

        // Safely encode the event object for the onclick attribute
        const eventString = JSON.stringify(event).replace(/'/g, "&apos;");

        item.innerHTML = `
            ${imageHtml}
            <div class="announcement-header">
                <div class="announcement-title">${event.title}</div>
                <div class="interest-display" title="${event.interest_count || 0} user(s) are interested">
                    <span class="material-symbols-outlined">group</span>
                    <span>${event.interest_count || 0} Interested</span>
                </div>
            </div>
            <div class="event-date">${event.posted_by || 'UIP Staff'} | Event Date: ${event.event_date_formatted || event.event_date}</div>
            <div class="event-status">Status: ${event.status || 'Ongoing'}</div>
            <div class="event-description">${event.content.replace(/\n/g, '<br>')}</div>
            <div class="event-actions">
                <button class="btn btn-edit" onclick='editEvent(${eventString})'><i class="fas fa-edit"></i> Edit</button>
                <button class="btn btn-danger" onclick="openDeleteConfirmation(${event.id})"><i class="fas fa-trash-alt"></i> Delete</button>           </div>
        `;
        eventsList.appendChild(item);
    });
};

    /**
     * Fetches all events from the server and triggers the rendering function.
     */
    const fetchEvents = async () => {
        try {
            // Appending a timestamp bypasses browser cache for this request
            const response = await fetch(`api_get_announcements.php?t=${new Date().getTime()}`);
            if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
            const events = await response.json();
            renderEvents(events);
        } catch (error) {
            console.error("Error fetching events:", error);
            eventsList.innerHTML = '<p style="color: red;">Failed to load events.</p>';
        }
    };
    
    /**
     * Handles form submission for both adding a new event and updating an existing one.
     * It uses FormData to correctly handle file uploads.
     */
    if (eventForm) {
        eventForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Use FormData to package the form's text fields and file uploads.
            const formData = new FormData();
            
            // Check if there's an event ID. If so, we're in "update" mode.
            const eventId = document.getElementById('eventId').value;
            
            // Append all form data.
            formData.append('id', eventId);
            formData.append('title', document.getElementById('eventTitle').value);
            formData.append('content', document.getElementById('eventDescription').value);
            formData.append('posted_by', document.getElementById('postedBy').value);
            formData.append('event_date', document.getElementById('eventDate').value);
            formData.append('status', 'Ongoing'); // Default status

            // Only append the image file if a new one was selected by the user.
            const imageInput = document.getElementById('eventImage');
            if (imageInput.files.length > 0) {
                formData.append('eventImage', imageInput.files[0]);
            }
        
            // Determine the correct API endpoint based on whether we are adding or updating.
            const apiEndpoint = eventId ? 'api_update_announcement.php' : 'api_add_announcement.php';
            
            try {
                // Send the data. The browser will automatically set the correct
                // 'multipart/form-data' Content-Type header when sending FormData.
                const response = await fetch(apiEndpoint, {
                    method: 'POST',
                    body: formData 
                });

                if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`Server error: ${errorText}`);
                }
                
                // If successful, refresh the event list and reset the form.
                await fetchEvents(); 
                resetForm();

            } catch (error) {
                console.error('Error saving event:', error);
                alert('Failed to save the event. See console for details.');
            }
        });
    }

    /**
     * Populates the form fields with an event's data for editing.
     * @param {object} event - The event object to be edited.
     */
    window.editEvent = (event) => {
        document.getElementById('eventId').value = event.id;
        document.getElementById('eventTitle').value = event.title;
        document.getElementById('eventDescription').value = event.content;
        document.getElementById('eventDate').value = event.event_date;
        document.getElementById('postedBy').value = event.posted_by;
        
        // Display the current image, if one exists.
        const currentImageDiv = document.getElementById('currentImage');
        if (event.image_path) {
            currentImageDiv.innerHTML = `<p style="font-size: 0.8rem; margin-bottom: 5px;">Current Image:</p><img src="${event.image_path}" width="100">`;
        } else {
            currentImageDiv.innerHTML = '';
        }

        // Update UI to reflect "edit" mode.
        document.getElementById('formTitle').innerHTML = '<i class="fas fa-edit"></i> Edit Event';
        eventForm.querySelector('button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Update Event';
    };

       // --- NEW MODAL LOGIC ---
    const deleteModal = document.getElementById('deleteConfirmModal');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    let eventIdToDelete = null; // Stores the ID of the event to be deleted

    /**
     * Opens the confirmation modal and sets which event to delete.
     * @param {number} id The ID of the event.
     */
    window.openDeleteConfirmation = (id) => {
        eventIdToDelete = id;
        deleteModal.classList.add('show');
    };
    
    /**
     * Closes the confirmation modal.
     */
    const closeDeleteConfirmation = () => {
        eventIdToDelete = null;
        deleteModal.classList.remove('show');
    };

    /**
     * Executes the actual deletion via API call.
     */
    const executeDelete = async () => {
        if (!eventIdToDelete) return;

        try {
            const response = await fetch('api_delete_announcement.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: eventIdToDelete })
            });
            if (!response.ok) throw new Error('Failed to delete event.');
            await fetchEvents(); // Refresh the list
        } catch (error) {
            console.error('Error deleting event:', error);
            alert('Could not delete the event.');
        } finally {
            closeDeleteConfirmation(); // Always close the modal afterwards
        }
    };

    // Add listeners to the modal buttons
    confirmDeleteBtn.addEventListener('click', executeDelete);
    cancelDeleteBtn.addEventListener('click', closeDeleteConfirmation);
    /**
     * Resets the form to its default "Add New Event" state.
     */
    window.resetForm = () => {
        eventForm.reset();
        document.getElementById('eventId').value = '';
        document.getElementById('currentImage').innerHTML = ''; 
        document.getElementById('formTitle').innerHTML = '<i class="fas fa-plus-circle"></i> Add New Event';
        eventForm.querySelector('button[type="submit"]').innerHTML = '<i class="fas fa-save"></i> Save Event';
    };

    // --- Initial Load ---
// This function call starts the entire process.
fetchAndPopulateHeader().then(() => { // <-- INAYOS ANG PANGALAN AT NAGDAGDAG NG ()
    // This code runs only AFTER the header has been successfully fetched and populated.
    if (loggedInUser) {
        // Now, load all the data specific to the events page.
        fetchEvents(); // Ito na ang maglo-load ng events.

        // Start the activity pinging service.
        pingActivity(); // Ping immediately on load.
        setInterval(pingActivity, 60000); // Continue to ping every 60 seconds.
    }
});
});