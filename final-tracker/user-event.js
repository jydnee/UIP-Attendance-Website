document.addEventListener('DOMContentLoaded', () => {
   
    const calendarDays = document.getElementById("calendar-days");
    const eventDisplay = document.getElementById("event-display");
    const monthButton = document.getElementById("month-button");
    const yearButton = document.getElementById("year-button");
    const monthDropdown = document.getElementById("month-dropdown");
    const yearDropdown = document.getElementById("year-dropdown");
    
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    let events = [];
    let currentDate = new Date();
    let currentUserId = null;

    async function loadAndPopulateHeaderProfile() {
        try {
            const response = await fetch(`api_get_user_stats.php?t=${new Date().getTime()}`);
            if (!response.ok) {
                if (response.status === 401) {
                    window.location.href = 'signin.html';
                }
                throw new Error('Could not fetch user profile.');
            }

            const result = await response.json();
            if (result.success && result.data) {
                const user = result.data;
                currentUserId = user.id;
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
            }
        } catch (error) {
            console.error("Failed to load header profile:", error);
        }
    }

    async function fetchEvents() {
        try {
            // --- highlight-start ---
            // === FIX #1: Removed the user_id from the URL ===
            const response = await fetch(`api_get_announcements.php?context=user&t=${new Date().getTime()}`); 
            // --- highlight-end ---
            if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
            
            const data = await response.json();
            events = data.map(ann => ({
                id: ann.id, 
                date: ann.event_date,
                title: ann.title,
                description: ann.content,
                image_path: ann.image_path,
                posted_by: ann.posted_by,
                event_date_formatted: ann.event_date_formatted,
                interest_count: ann.interest_count,
                is_interested: ann.is_interested   
            }));
            renderCalendar();
            const todayStr = new Date().toLocaleDateString('en-CA'); 
            displayEventsForDate(todayStr);
            document.querySelectorAll(`.day[data-date='${todayStr}']`).forEach(el => el.classList.add('selected'));
        } catch (error) { 
            console.error("Error fetching events:", error); 
            eventDisplay.innerHTML = `<h2>Events</h2><p>Could not load events.</p>`;
        }
    }

    function displayEventsForDate(dateStr) {
        const selectedDate = new Date(dateStr + 'T00:00:00');
        const dayEvents = events.filter(e => e.date === dateStr);
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        eventDisplay.innerHTML = `<h2>Events for ${selectedDate.toLocaleString(undefined, options)}</h2>`;

        if (dayEvents.length > 0) {
            dayEvents.forEach(event => {
                const imageHtml = event.image_path ? `<img src="${event.image_path}" alt="${event.title}" style="width: 100%; border-radius: 8px; margin-bottom: 15px;">` : '';
                const isInterested = event.is_interested;
                const buttonHtml = `
                    <button class="interested-btn" data-announcement-id="${event.id}" ${isInterested ? 'disabled' : ''}>
                        <span class="material-symbols-outlined">thumb_up</span>
                        ${isInterested ? 'Interested' : 'Be Interested'}
                    </button>
                `;
                eventDisplay.innerHTML += `
                    <div class="event-item">
                        ${imageHtml}
                        <div class="announcement-header">
                            <h3>${event.title}</h3>
                            <div class="interest-count">${event.interest_count || 0} interested</div>
                        </div>
                        <div class="event-date" style="color: #6c757d; font-size: 14px; margin-bottom: 8px; font-weight: 600;">
                            ${event.posted_by || 'UIP Staff'} | Event Date: ${event.event_date_formatted}
                        </div>
                        <p>${event.description}</p>
                        <div class="announcement-footer">
                            ${buttonHtml}
                        </div>
                    </div>`;
            });
        } else {
            eventDisplay.innerHTML += '<p>No activities have been scheduled yet.</p>';
        }
    }

    eventDisplay.addEventListener('click', async (e) => {
        const button = e.target.closest('.interested-btn');
        if (button) {
            const announcementId = button.dataset.announcementId;
            button.disabled = true;
            button.innerHTML = `<span class="material-symbols-outlined">hourglass_top</span> Processing...`;
            try {
                // --- highlight-start ---
                // === FIX #2: Removed the userId from the body ===
                const response = await fetch('api_record_interest.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        announcementId: announcementId,
                        userId: currentUserId // Add the user ID here
                    })
                });
                // --- highlight-end ---
                const result = await response.json();
                if (result.success) {
                    button.innerHTML = `<span class="material-symbols-outlined">thumb_up</span> Interested`;
                    const interestCountElem = button.closest('.event-item').querySelector('.interest-count');
                    if(interestCountElem) {
                        const currentCount = parseInt(interestCountElem.textContent) || 0;
                        interestCountElem.textContent = `${currentCount + 1} interested`;
                    }
                    const eventInState = events.find(ev => ev.id == announcementId);
                    if (eventInState) {
                        eventInState.is_interested = true;
                        eventInState.interest_count++;
                    }
                } else {
                    throw new Error(result.message || 'Failed to record interest.');
                }
            } catch (error) {
                console.error("Interest button error:", error);
                alert('Error: ' + error.message);
                button.disabled = false; 
                button.innerHTML = `<span class="material-symbols-outlined">thumb_up</span> Be Interested`;
            }
        }
    });

    function renderCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        monthButton.textContent = months[month];
        yearButton.textContent = year;
        calendarDays.innerHTML = "";
        
        const today = new Date();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < firstDay; i++) {
            calendarDays.innerHTML += `<div class="day other-month"></div>`;
        }

        for (let d = 1; d <= daysInMonth; d++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const dayDiv = document.createElement("div");
            dayDiv.textContent = d;
            dayDiv.className = "day";
            dayDiv.dataset.date = dateStr;
            
            const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear();
            const hasEvent = events.some(e => e.date === dateStr);
            if (isToday) dayDiv.classList.add("today");
            if (hasEvent) dayDiv.classList.add("has-event");
            dayDiv.addEventListener("click", () => {
                document.querySelectorAll(".day.selected").forEach(el => el.classList.remove("selected"));
                dayDiv.classList.add("selected");
                displayEventsForDate(dateStr);
            });
            calendarDays.appendChild(dayDiv);
        }
    }

    async function pingActivity() {
        try {
            // --- highlight-start ---
            // === FIX #3: Removed all localStorage logic ===
            await fetch('api_ping.php', { method: 'POST' });
            // --- highlight-end ---
        } catch (error) {
            console.error('Ping failed:', error);
        }
    }

    document.getElementById("prevMonthBtn")?.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
    document.getElementById("nextMonthBtn")?.addEventListener("click", () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });

    monthButton.addEventListener("click", (e) => { e.stopPropagation(); monthDropdown.classList.toggle("show"); yearDropdown.classList.remove("show"); });
    yearButton.addEventListener("click", (e) => { e.stopPropagation(); yearDropdown.classList.toggle("show"); monthDropdown.classList.remove("show"); });

    monthDropdown.querySelector(".picker-grid").innerHTML = months.map((m, i) => `<button data-month="${i}">${m.substring(0,3)}</button>`).join('');
    monthDropdown.addEventListener('click', (e) => {
        if (e.target.dataset.month) {
            currentDate.setMonth(parseInt(e.target.dataset.month));
            renderCalendar();
            monthDropdown.classList.remove("show");
        }
    });

    const currentYear = new Date().getFullYear();
    let yearHTML = '';
    for (let y = currentYear - 5; y <= currentYear + 5; y++) { yearHTML += `<button>${y}</button>`; }
    yearDropdown.querySelector(".picker-grid").innerHTML = yearHTML;
    yearDropdown.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') {
            currentDate.setFullYear(parseInt(e.target.textContent));
            renderCalendar();
            yearDropdown.classList.remove("show");
        }
    });

    const userProfile = document.querySelector('.user-profile');
    const userDropdown = document.getElementById('userDropdown');
    const logoutBtn = document.getElementById('logoutBtn');
    if (userProfile) { userProfile.addEventListener('click', (e) => { e.stopPropagation(); userDropdown?.classList.toggle('show'); }); }
    document.addEventListener('click', () => { userDropdown?.classList.remove('show'); });
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                // --- highlight-start ---
                // === FIX #4: Removed all localStorage logic ===
                await fetch('api_logout.php', { method: 'POST' });
                // --- highlight-end ---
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

    loadAndPopulateHeaderProfile();
    fetchEvents();
    pingActivity();
    setInterval(pingActivity, 60000);
});