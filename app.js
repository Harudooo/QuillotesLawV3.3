document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const loginTrigger = document.getElementById('login-trigger');
    const authModal = document.getElementById('auth-modal');
    const closeModal = document.getElementById('close-modal');

    const loginContainer = document.getElementById('login-container');
    const signupContainer = document.getElementById('signup-container');
    const toSignup = document.getElementById('to-signup');
    const toLogin = document.getElementById('to-login');

    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');

    const loggedOutState = document.getElementById('logged-out-state');
    const loggedInState = document.getElementById('logged-in-state');
    const currentUserKey = 'quillotes_current_user';
    const usersKey = 'quillotes_users';
    const adminSessionKey = 'quillotes_admin_session';
    const adminCredentials = {
        email: 'quill_1234@gmail.com',
        password: '1234'
    };
    const profileTrigger = document.getElementById('profile-trigger');
    const profileDropdownMenu = document.getElementById('profile-dropdown-menu');
    const editProfileTrigger = document.getElementById('edit-profile-trigger');
    const logoutTrigger = document.getElementById('logout-trigger');

    // Login logic elements
    const loginEmail = document.getElementById('login-email');
    const loginPassword = document.getElementById('login-password');
    const loginError = document.getElementById('login-error');

    // Signup logic elements
    const signupUsername = document.getElementById('signup-username');
    const signupEmail = document.getElementById('signup-email');
    const signupPassword = document.getElementById('signup-password');
    const signupError = document.getElementById('signup-error');
    const usernameStatus = document.getElementById('username-status');
    let usernameIsAvailable = false;
    let usernameCheckTimer;

    const getCurrentUser = () => JSON.parse(localStorage.getItem(currentUserKey) || 'null');

    const getLocalUsers = () => JSON.parse(localStorage.getItem(usersKey) || '[]');

    const saveLocalUsers = (users) => {
        localStorage.setItem(usersKey, JSON.stringify(users));
    };

    const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

    const toPublicUser = (user) => ({
        UserID: user.UserID,
        username: user.username,
        email: user.email
    });

    const getUserName = (user) => String((user && (user.username || user.UserID)) || '').trim();

    const removeLocalUser = (user) => {
        const username = getUserName(user).toLowerCase();
        const email = normalizeEmail(user && user.email);
        const users = getLocalUsers().filter(localUser => {
            const localUsername = String(localUser.username || '').trim().toLowerCase();
            const localEmail = normalizeEmail(localUser.email);
            return localUsername !== username && localEmail !== email;
        });
        saveLocalUsers(users);
    };

    const verifyRegisteredUser = async (user) => {
        const username = getUserName(user).toLowerCase();
        const email = normalizeEmail(user && user.email);
        return getLocalUsers().some(localUser => {
            return String(localUser.username || '').trim().toLowerCase() === username ||
                normalizeEmail(localUser.email) === email;
        });
    };

    const localCheckUsername = (username) => {
        const cleanUsername = String(username || '').trim().toLowerCase();
        const users = getLocalUsers();
        const usernameExists = users.some(user => {
            return String(user.username || '').trim().toLowerCase() === cleanUsername;
        });

        return {
            success: true,
            available: Boolean(cleanUsername) && !usernameExists,
            message: cleanUsername
                ? (usernameExists ? 'This username is already registered.' : 'Username is available.')
                : ''
        };
    };

    const localSignup = ({ username, email, password }) => {
        const cleanUsername = String(username || '').trim();
        const cleanEmail = normalizeEmail(email);
        const cleanPassword = String(password || '');
        const users = getLocalUsers();

        if (!cleanUsername || !cleanEmail || !cleanPassword) {
            throw new Error('Please fill in all signup fields.');
        }

        if (users.some(user => user.email === cleanEmail)) {
            throw new Error('This email is already registered.');
        }

        if (users.some(user => String(user.username || '').trim().toLowerCase() === cleanUsername.toLowerCase())) {
            throw new Error('This username is already registered.');
        }

        const user = {
            UserID: `local-${Date.now()}`,
            username: cleanUsername,
            email: cleanEmail,
            password: cleanPassword
        };

        users.push(user);
        saveLocalUsers(users);

        return {
            success: true,
            user: toPublicUser(user)
        };
    };

    const localLogin = ({ email, password }) => {
        const cleanEmail = normalizeEmail(email);
        const cleanPassword = String(password || '');
        const user = getLocalUsers().find(localUser => {
            return localUser.email === cleanEmail && localUser.password === cleanPassword;
        });

        if (!user) {
            throw new Error('Wrong password or email.');
        }

        return {
            success: true,
            user: toPublicUser(user)
        };
    };

    const setUsernameStatus = (message, statusClass) => {
        if (!usernameStatus) return;

        usernameStatus.textContent = message;
        usernameStatus.className = 'username-status';
        if (statusClass) usernameStatus.classList.add(statusClass);
    };

    const checkUsernameAvailability = async () => {
        const username = signupUsername.value.trim();
        usernameIsAvailable = false;

        if (!username) {
            setUsernameStatus('', '');
            return false;
        }

        const result = localCheckUsername(username);
        usernameIsAvailable = result.available;
        setUsernameStatus(result.message, result.available ? 'available' : 'taken');
        return usernameIsAvailable;
    };

    // Messages (now Appointment) Logic Elements
    const messagesTrigger = document.getElementById('messages-trigger');
    const mobileMessagesTrigger = document.getElementById('mobile-messages-trigger');
    const messagesPanel = document.getElementById('messages-panel');
    const closeMessagesBtn = document.getElementById('close-messages');
    const messagesList = document.getElementById('messages-list');
    const messagesEmptyState = document.getElementById('messages-empty-state');
    const appointmentAllFilter = document.getElementById('appointment-all-filter');
    const appointmentMonthFilter = document.getElementById('appointment-month-filter');
    const appointmentYearFilter = document.getElementById('appointment-year-filter');
    const userTrashFilter = document.getElementById('user-trash-filter');
    const appointmentsKey = 'quillotes_appointments';
    const userTrashKey = 'quillotes_user_trash_appointments';
    const appointmentDetailModal = document.getElementById('appointment-detail-modal');
    const closeAppointmentDetailModal = document.getElementById('close-appointment-detail-modal');
    const detailAppointmentId = document.getElementById('detail-appointment-id');
    const detailStatus = document.getElementById('detail-status');
    const detailDate = document.getElementById('detail-date');
    const detailTime = document.getElementById('detail-time');
    const detailLocation = document.getElementById('detail-location');
    const detailPurpose = document.getElementById('detail-purpose');

    // Page Switching Elements
    const navHome = document.getElementById('nav-home');
    const navServices = document.getElementById('nav-services');
    const homePage = document.getElementById('home-page');
    const servicesPage = document.getElementById('services-page');

    // Helper to reset warning highlights
    const resetLoginHighlight = () => {
        const loginPromptText = document.querySelector('#login-container .need-login-text');
        if (loginPromptText) {
            loginPromptText.style.color = '';
            loginPromptText.style.fontWeight = '';
            loginPromptText.style.opacity = '';
        }
    };

    // ---------------- MOBILE / TABLET HAMBURGER MENU ----------------
    const navCenter = document.querySelector('.nav-center');
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mobileDropdownMenu = document.getElementById('mobile-dropdown-menu');
    const mobileLoggedOutMenu = document.getElementById('mobile-logged-out-menu');
    const mobileLoggedInMenu = document.getElementById('mobile-logged-in-menu');
    const mobileLoginTrigger = document.getElementById('mobile-login-trigger');
    const mobileProfileTrigger = document.getElementById('mobile-profile-trigger');
    const mobileLogoutTrigger = document.getElementById('mobile-logout-trigger');
    const mobileNavHome = document.getElementById('mobile-nav-home');
    const mobileNavServices = document.getElementById('mobile-nav-services');
    const mobileNavHomeAuth = document.getElementById('mobile-nav-home-auth');
    const mobileNavServicesAuth = document.getElementById('mobile-nav-services-auth');

    const closeMobileMenu = () => {
        if (mobileDropdownMenu) mobileDropdownMenu.classList.remove('show');
    };

    const closeProfileMenu = () => {
        if (profileDropdownMenu) profileDropdownMenu.classList.remove('show');
        if (profileTrigger) profileTrigger.setAttribute('aria-expanded', 'false');
    };

    const syncMobileMenuState = () => {
        const isLoggedIn = loggedInState.style.display === 'flex';

        if (mobileLoggedOutMenu) mobileLoggedOutMenu.style.display = isLoggedIn ? 'none' : 'block';
        if (mobileLoggedInMenu) mobileLoggedInMenu.style.display = isLoggedIn ? 'block' : 'none';
        if (mobileMessagesTrigger) mobileMessagesTrigger.style.display = isLoggedIn ? 'inline-flex' : 'none';
    };

    const showLoggedInState = (user) => {
        localStorage.setItem(currentUserKey, JSON.stringify(user));
        loggedOutState.style.display = 'none';
        loggedInState.style.display = 'flex';
        syncMobileMenuState();
    };

    const showLoggedOutState = () => {
        localStorage.removeItem(currentUserKey);
        loggedInState.style.display = 'none';
        loggedOutState.style.display = 'flex';
        closeProfileMenu();
        syncMobileMenuState();
    };

    if (hamburgerBtn && mobileDropdownMenu) {
        hamburgerBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            syncMobileMenuState();
            mobileDropdownMenu.classList.toggle('show');
        });
    }

    if (mobileLoginTrigger) {
        mobileLoginTrigger.addEventListener('click', () => {
            closeMobileMenu();
            resetLoginHighlight();
            authModal.style.display = 'flex';
            loginContainer.style.display = 'block';
            signupContainer.style.display = 'none';
        });
    }

    if (mobileLogoutTrigger) {
        mobileLogoutTrigger.addEventListener('click', () => {
            closeMobileMenu();
            showLoggedOutState();
            alert('Successfully Logged Out');
        });
    }

    if (mobileProfileTrigger) {
        mobileProfileTrigger.addEventListener('click', () => {
            closeMobileMenu();
        });
    }

    if (profileTrigger && profileDropdownMenu) {
        profileTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            closeMobileMenu();
            const willShow = !profileDropdownMenu.classList.contains('show');
            profileDropdownMenu.classList.toggle('show', willShow);
            profileTrigger.setAttribute('aria-expanded', String(willShow));
        });
    }

    if (editProfileTrigger) {
        editProfileTrigger.addEventListener('click', () => {
            closeProfileMenu();
        });
    }

    if (logoutTrigger) {
        logoutTrigger.addEventListener('click', () => {
            closeProfileMenu();
            showLoggedOutState();
            alert('Successfully Logged Out');
        });
    }

    [mobileNavHome, mobileNavHomeAuth].forEach(button => {
        if (button) button.addEventListener('click', () => {
            closeMobileMenu();
            if (navHome) navHome.click();
        });
    });

    [mobileNavServices, mobileNavServicesAuth].forEach(button => {
        if (button) button.addEventListener('click', () => {
            closeMobileMenu();
            if (navServices) navServices.click();
        });
    });

    const handleResponsiveNav = () => {
        if (window.innerWidth <= 850) {
            if (navCenter) navCenter.style.display = 'none';
            syncMobileMenuState();
        } else {
            closeMobileMenu();
            if (navCenter) navCenter.style.display = 'flex';
        }
    };

    window.addEventListener('resize', handleResponsiveNav);
    handleResponsiveNav();

    // Change Messages icon into Appointment icon
    if (messagesTrigger) {
        messagesTrigger.innerHTML = '<i class="fa-solid fa-calendar-check"></i>';
        messagesTrigger.title = 'Appointments';
    }

    // 2. Open/Close Modal
    loginTrigger.addEventListener('click', () => {
        resetLoginHighlight();
        authModal.style.display = 'flex';
    });

    closeModal.addEventListener('click', () => {
        authModal.style.display = 'none';
        loginError.style.display = 'none';
        signupError.style.display = 'none';
        resetLoginHighlight();
    });

    window.addEventListener('click', (e) => {
        if (e.target === authModal) {
            authModal.style.display = 'none';
            loginError.style.display = 'none';
            signupError.style.display = 'none';
            resetLoginHighlight();
        }
    });

    // 3. Switch between Login and Signup
    toSignup.addEventListener('click', (e) => {
        e.preventDefault();
        loginError.style.display = 'none';
        loginContainer.style.display = 'none';
        signupContainer.style.display = 'block';
    });

    toLogin.addEventListener('click', (e) => {
        e.preventDefault();
        signupError.style.display = 'none';
        signupContainer.style.display = 'none';
        loginContainer.style.display = 'block';
    });

    const storedUser = getCurrentUser();
    if (storedUser) {
        showLoggedInState(storedUser);
        verifyRegisteredUser(storedUser).then((accountExists) => {
            if (!accountExists) {
                removeLocalUser(storedUser);
                showLoggedOutState();
            }
        }).catch(() => {
            showLoggedOutState();
        });
    }

    // 4. Handle Login/Signup
    const handleLogin = async (e) => {
        e.preventDefault();
        loginError.style.display = 'none';

        if (
            normalizeEmail(loginEmail.value) === adminCredentials.email &&
            loginPassword.value === adminCredentials.password
        ) {
            localStorage.setItem(adminSessionKey, 'true');
            localStorage.removeItem(currentUserKey);
            authModal.style.display = 'none';
            loginForm.reset();
            window.location.href = 'admin/dashboard.html';
            return;
        }

        try {
            let result;

            result = localLogin({
                email: loginEmail.value,
                password: loginPassword.value
            });

            loginError.style.display = 'none';
            authModal.style.display = 'none';
            showLoggedInState(result.user);
            loginForm.reset();
            await syncAppointmentsFromServer();
            renderAppointments();
            resetLoginHighlight();
            alert('Successfully Logged In');
        } catch (error) {
            loginError.textContent = error.message;
            loginError.style.display = 'block';
        }
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        signupError.style.display = 'none';

        try {
            const usernameAvailable = await checkUsernameAvailability();
            if (!usernameAvailable) {
                signupError.textContent = 'Please choose an available username.';
                signupError.style.display = 'block';
                return;
            }

            let result;

            result = localSignup({
                username: signupUsername.value,
                email: signupEmail.value,
                password: signupPassword.value
            });

            signupError.style.display = 'none';
            signupForm.reset();
            usernameIsAvailable = false;
            setUsernameStatus('', '');
            authModal.style.display = 'flex';
            signupContainer.style.display = 'none';
            loginContainer.style.display = 'block';
            resetLoginHighlight();
            alert('Successfully Signed Up');
        } catch (error) {
            signupError.textContent = error.message;
            signupError.style.display = 'block';
        }
    };

    loginForm.addEventListener('submit', handleLogin);
    signupForm.addEventListener('submit', handleSignup);

    if (signupUsername) {
        signupUsername.addEventListener('input', () => {
            clearTimeout(usernameCheckTimer);
            usernameIsAvailable = false;
            usernameCheckTimer = setTimeout(checkUsernameAvailability, 350);
        });
    }

    // 5. Navigation
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
        });
    });

    if (navHome && navServices && homePage && servicesPage) {
        navHome.addEventListener('click', () => {
            homePage.style.display = 'flex';
            servicesPage.style.display = 'none';
        });

        navServices.addEventListener('click', () => {
            homePage.style.display = 'none';
            servicesPage.style.display = 'block';
        });
    }

    // 6. Accordion
    const accordionHeaders = document.querySelectorAll('.accordion-header');
    accordionHeaders.forEach(header => {
        header.addEventListener('click', () => {
            const item = header.parentElement;
            const content = header.nextElementSibling;

            const allItems = document.querySelectorAll('.accordion-item');
            allItems.forEach(otherItem => {
                if (otherItem !== item && otherItem.classList.contains('active')) {
                    otherItem.classList.remove('active');
                    otherItem.querySelector('.accordion-content').style.maxHeight = null;
                }
            });

            item.classList.toggle('active');
            if (item.classList.contains('active')) {
                content.style.maxHeight = content.scrollHeight + "px";
            } else {
                content.style.maxHeight = null;
            }
        });
    });

    const escapeHTML = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        const months = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];
        const month = months[date.getMonth()];
        const day = String(date.getDate()).padStart(2, '0');
        const year = date.getFullYear();
        return `${month} ${day}-${year}`;
    };

    const parseDateInputValue = (dateStr) => {
        const [year, month, day] = String(dateStr || '').split('-').map(Number);
        if (!year || !month || !day) return null;
        return { year, month, day };
    };

    const toDateInputValue = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const addDays = (dateStr, days) => {
        const parts = parseDateInputValue(dateStr);
        if (!parts) return '';
        const date = new Date(parts.year, parts.month - 1, parts.day + days);
        return toDateInputValue(date);
    };

    const formatDateRange = (dates) => {
        if (!Array.isArray(dates) || dates.length === 0) return '';

        const first = new Date(`${dates[0]}T00:00:00`);
        const last = new Date(`${dates[dates.length - 1]}T00:00:00`);
        if (Number.isNaN(first.getTime()) || Number.isNaN(last.getTime())) return '';

        const month = first.toLocaleDateString('en-US', { month: 'long' });
        const lastMonth = last.toLocaleDateString('en-US', { month: 'long' });
        const firstDay = first.getDate();
        const lastDay = last.getDate();
        const year = first.getFullYear();
        const lastYear = last.getFullYear();

        if (month === lastMonth && year === lastYear) {
            return `${month} ${firstDay}\u2013${lastDay}, ${year}`;
        }

        if (year === lastYear) {
            return `${month} ${firstDay}\u2013${lastMonth} ${lastDay}, ${year}`;
        }

        return `${month} ${firstDay}, ${year}\u2013${lastMonth} ${lastDay}, ${lastYear}`;
    };

    const normalizeRecordStatus = (status) => {
        const value = String(status || 'Pending').trim();
        return value === 'Under Review' || value === 'Confirmed' ? 'Pending' : value;
    };

    const formatTime = (timeStr) => {
        if (!timeStr) return '';
        const [hourValue, minute] = timeStr.split(':');
        let hour = Number(hourValue);
        const period = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12 || 12;
        return `${hour}:${minute} ${period}`;
    };

    const formatAppointmentId = (id) => {
        if (!id) return '';
        const value = String(id);
        return value.startsWith('APT-') ? value : `APT-${value}`;
    };

    const getAppointments = () => JSON.parse(localStorage.getItem(appointmentsKey) || '[]');

    const saveAppointments = (appointments) => {
        localStorage.setItem(appointmentsKey, JSON.stringify(appointments));
    };

    const getUserTrashIds = () => JSON.parse(localStorage.getItem(userTrashKey) || '[]');

    const saveUserTrashIds = (trashIds) => {
        localStorage.setItem(userTrashKey, JSON.stringify([...new Set(trashIds)]));
    };

    let showingUserTrash = false;

    const syncAppointmentsFromServer = async () => {
        return Promise.resolve();
    };

    const renderYearFilter = () => {
        if (!appointmentYearFilter) return;

        const currentYear = new Date().getFullYear();
        const years = new Set([currentYear - 1, currentYear, currentYear + 1]);

        const currentUser = getCurrentUser();
        getAppointments().filter(appointment => {
            return currentUser && appointment.userId === currentUser.UserID;
        }).forEach(appointment => {
            (appointment.dates || []).forEach(date => {
                if (/^\d{4}-\d{2}-\d{2}$/.test(date)) years.add(Number(date.slice(0, 4)));
            });
        });

        const selectedYear = appointmentYearFilter.value;
        appointmentYearFilter.innerHTML = '<option value="">Year</option>';
        [...years].sort((a, b) => a - b).forEach(year => {
            const option = document.createElement('option');
            option.value = String(year);
            option.textContent = String(year);
            appointmentYearFilter.appendChild(option);
        });
        appointmentYearFilter.value = selectedYear;
    };

    // 7. Messages/Appointment UI
    const updateMessagesUI = () => {
        if (messagesList.children.length === 0) {
            messagesEmptyState.style.display = 'flex';
            messagesList.style.display = 'none';
        } else {
            messagesEmptyState.style.display = 'none';
            messagesList.style.display = 'block';
        }
    };

    const renderAppointments = () => {
        renderYearFilter();

        const currentUser = getCurrentUser();
        const trashIds = new Set(getUserTrashIds());
        const appointments = getAppointments().filter(appointment => {
            const isDeleted = trashIds.has(formatAppointmentId(appointment.id));
            return currentUser &&
                appointment.userId === currentUser.UserID &&
                (showingUserTrash ? isDeleted : !isDeleted);
        });
        const selectedMonth = appointmentMonthFilter ? appointmentMonthFilter.value : '';
        const selectedYear = appointmentYearFilter ? appointmentYearFilter.value : '';
        const hasDateFilter = selectedMonth || selectedYear;
        const visibleAppointments = hasDateFilter
            ? appointments.filter(appointment => (appointment.dates || []).some(date => {
                if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
                const [year, month] = date.split('-');
                return (!selectedYear || year === selectedYear) &&
                    (!selectedMonth || month === selectedMonth);
            }))
            : [...appointments].sort((a, b) => {
                const dateA = new Date(a.submittedAt || a.id || 0).getTime();
                const dateB = new Date(b.submittedAt || b.id || 0).getTime();
                return dateB - dateA;
            });

        if (appointments.length === 0) {
            messagesList.innerHTML = '';
            updateMessagesUI();
            return;
        }

        if (visibleAppointments.length === 0) {
            messagesList.innerHTML = `
                <div class="appointments-no-results">
                    No appointments found for the selected month and year.
                </div>
            `;
            updateMessagesUI();
            return;
        }

        const cards = visibleAppointments.map((appointment) => {
            const dateRange = appointment.dateRange || formatDateRange(appointment.dates || []);
            const status = normalizeRecordStatus(appointment.status);
            const submittedDate = formatDate(appointment.submittedAt || appointment.id);

            return `
                <div
                    class="appointment-card"
                    role="button"
                    tabindex="0"
                    data-appointment-id="${escapeHTML(formatAppointmentId(appointment.id))}"
                    data-date="${escapeHTML(dateRange)}"
                    data-time="${escapeHTML(formatTime(appointment.time))}"
                    data-location="${escapeHTML(appointment.location)}"
                    data-purpose="${escapeHTML(appointment.purpose)}"
                    data-status="${escapeHTML(status)}"
                    data-review-request="${escapeHTML(appointment.reviewRequest || '')}"
                >
                    <div class="appointment-date">
                        ${escapeHTML(submittedDate)}
                    </div>
                    <div class="appointment-preview">
                        <div class="appointment-main">
                            <h3>Atty. Balvin Quillotes</h3>
                            <p>${escapeHTML(appointment.purpose)}</p>
                        </div>
                        <div class="appointment-row-actions">
                            <div class="status ${status.toLowerCase().replace(/\s+/g, '-')}">
                                ${escapeHTML(status)}
                            </div>
                            <div class="admin-row-menu user-row-menu">
                                <button class="admin-menu-trigger" type="button" data-action="menu" data-id="${escapeHTML(formatAppointmentId(appointment.id))}" aria-label="Appointment actions">
                                    &#8942;
                                </button>
                                <div class="admin-row-menu-list">
                                    ${showingUserTrash
                                        ? `<button type="button" data-action="undo" data-id="${escapeHTML(formatAppointmentId(appointment.id))}">Undo</button>`
                                        : `<button type="button" data-action="delete" data-id="${escapeHTML(formatAppointmentId(appointment.id))}">Delete</button>`
                                    }
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        messagesList.innerHTML = `
            <section class="appointment-section">
                <div class="appointment-grid">
                    ${cards}
                </div>
            </section>
        `;
        updateMessagesUI();
    };

    renderAppointments();
    syncAppointmentsFromServer().then(renderAppointments);

    if (appointmentAllFilter) {
        appointmentAllFilter.addEventListener('click', () => {
            if (appointmentMonthFilter) appointmentMonthFilter.value = '';
            if (appointmentYearFilter) appointmentYearFilter.value = '';
            renderAppointments();
        });
    }
    if (appointmentMonthFilter) {
        appointmentMonthFilter.addEventListener('change', () => {
            renderAppointments();
        });
    }
    if (appointmentYearFilter) {
        appointmentYearFilter.addEventListener('change', () => {
            renderAppointments();
        });
    }

    if (userTrashFilter) {
        userTrashFilter.addEventListener('click', () => {
            showingUserTrash = !showingUserTrash;
            userTrashFilter.classList.toggle('active', showingUserTrash);
            renderAppointments();
        });
    }

    let activeAppointmentId = '';

    const openAppointmentDetail = (card) => {
        if (!appointmentDetailModal) return;

        activeAppointmentId = card.dataset.appointmentId || '';
        detailAppointmentId.textContent = activeAppointmentId;
        if (detailStatus) {
            const status = card.dataset.status || 'Pending';
            const statusClass = status.toLowerCase().replace(/\s+/g, '-');
            detailStatus.textContent = status;
            detailStatus.className = `appointment-status-badge ${statusClass}`;
        }
        detailDate.textContent = card.dataset.date || '';
        detailTime.textContent = card.dataset.time || '';
        detailLocation.textContent = card.dataset.location || '';
        detailPurpose.textContent = card.dataset.purpose || '';
        const reviewRequest = card.dataset.reviewRequest || '';
        const rescheduleReviewLabel = document.getElementById('reschedule-review-label');
        const cancelReviewLabel = document.getElementById('cancel-review-label');
        if (rescheduleReviewLabel) rescheduleReviewLabel.classList.toggle('show', reviewRequest === 'reschedule');
        if (cancelReviewLabel) cancelReviewLabel.classList.toggle('show', reviewRequest === 'cancel');
        appointmentDetailModal.style.display = 'flex';
    };

    if (messagesList) {
        messagesList.addEventListener('click', (e) => {
            const menuTrigger = e.target.closest('[data-action="menu"]');
            if (menuTrigger) {
                e.stopPropagation();
                const menu = menuTrigger.closest('.admin-row-menu');
                document.querySelectorAll('.admin-row-menu.show').forEach((openMenu) => {
                    if (openMenu !== menu) openMenu.classList.remove('show');
                });
                menu.classList.toggle('show');
                return;
            }

            const actionButton = e.target.closest('[data-action]');
            if (actionButton) {
                e.stopPropagation();
                const card = [...messagesList.querySelectorAll('.appointment-card')]
                    .find(appointmentCard => appointmentCard.dataset.appointmentId === actionButton.dataset.id);
                if (!card) return;

                if (actionButton.dataset.action === 'delete') {
                    saveUserTrashIds([...getUserTrashIds(), actionButton.dataset.id]);
                    renderAppointments();
                    alert('Appointment moved to Trash.');
                    return;
                }

                if (actionButton.dataset.action === 'undo') {
                    saveUserTrashIds(getUserTrashIds().filter(id => id !== actionButton.dataset.id));
                    renderAppointments();
                    alert('Appointment restored.');
                }

                return;
            }

            const card = e.target.closest('.appointment-card');
            if (!card) return;
            openAppointmentDetail(card);
        });

        messagesList.addEventListener('keydown', (e) => {
            const card = e.target.closest('.appointment-card');
            if (!card || (e.key !== 'Enter' && e.key !== ' ')) return;
            e.preventDefault();
            openAppointmentDetail(card);
        });
    }

    if (closeAppointmentDetailModal) {
        closeAppointmentDetailModal.addEventListener('click', () => {
            appointmentDetailModal.style.display = 'none';
        });
    }

    const toggleMessagesPanel = () => {
        updateMessagesUI();
        messagesPanel.classList.toggle('show');
        syncAppointmentsFromServer().then(renderAppointments);
    };

    if (messagesTrigger) {
        messagesTrigger.addEventListener('click', toggleMessagesPanel);
    }

    if (mobileMessagesTrigger) {
        mobileMessagesTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            closeMobileMenu();
            toggleMessagesPanel();
        });
    }

    if (closeMessagesBtn) {
        closeMessagesBtn.addEventListener('click', toggleMessagesPanel);
    }

    window.addEventListener('click', (e) => {
        if (profileDropdownMenu &&
            profileDropdownMenu.classList.contains('show') &&
            !profileDropdownMenu.contains(e.target) &&
            (!profileTrigger || !profileTrigger.contains(e.target))) {
            closeProfileMenu();
        }

        if (mobileDropdownMenu &&
            mobileDropdownMenu.classList.contains('show') &&
            !mobileDropdownMenu.contains(e.target) &&
            !hamburgerBtn.contains(e.target)) {
            closeMobileMenu();
        }

        if (messagesPanel.classList.contains('show') &&
            !messagesPanel.contains(e.target) &&
            !messagesTrigger.contains(e.target) &&
            (!mobileMessagesTrigger || !mobileMessagesTrigger.contains(e.target))) {
            toggleMessagesPanel();
        }

        if (!e.target.closest('.admin-row-menu')) {
            document.querySelectorAll('.admin-row-menu.show').forEach((menu) => menu.classList.remove('show'));
        }
    });

    // Appointment form logic (unchanged core behavior)
    const appointmentModal = document.getElementById('appointment-modal');
    const closeAptModal = document.getElementById('close-appointment-modal');
    const aptForm = document.getElementById('appointment-form');
    const aptName = document.getElementById('apt-name');
    const aptEmail = document.getElementById('apt-email');
    const aptPhone = document.getElementById('apt-phone');
    const aptAddress = document.getElementById('apt-address');
    const aptService = document.getElementById('apt-service');
    const aptTime = document.getElementById('apt-time');
    const aptOffice = document.getElementById('apt-office');
    const dateInput = document.getElementById('date-input');
    const addDateBtn = document.getElementById('add-date-btn');
    const dateContainer = document.getElementById('selected-dates-container');
    const aptIdFile = document.getElementById('apt-id-file');
    const rescheduleModal = document.getElementById('reschedule-modal');
    const closeRescheduleModal = document.getElementById('close-reschedule-modal');
    const rescheduleForm = document.getElementById('reschedule-form');
    const rescheduleDate = document.getElementById('reschedule-date');
    const rescheduleTime = document.getElementById('reschedule-time');
    const rescheduleLocation = document.getElementById('reschedule-location');
    const rescheduleDatePreview = document.getElementById('reschedule-date-preview');

    let selectedDates = [];

    const openAppointmentModal = async (e) => {
        if (e) e.preventDefault();

        const isLoggedIn = loggedInState.style.display === 'flex';

        if (isLoggedIn) {
            const currentUser = getCurrentUser();
            let accountExists = false;
            try {
                accountExists = await verifyRegisteredUser(currentUser);
            } catch (error) {
                accountExists = false;
            }

            if (!accountExists) {
                removeLocalUser(currentUser);
                showLoggedOutState();
                alert('This account no longer exists. Please sign up again.');
                return;
            }

            if (aptEmail) {
                aptEmail.value = currentUser && currentUser.email ? currentUser.email : '';
                aptEmail.readOnly = true;
            }
            appointmentModal.style.display = 'flex';
        } else {
            authModal.style.display = 'flex';
            loginContainer.style.display = 'block';
            signupContainer.style.display = 'none';

            const loginPromptText = document.querySelector('#login-container .need-login-text');
            if (loginPromptText) {
                loginPromptText.style.color = 'var(--error-red)';
                loginPromptText.style.fontWeight = '700';
                loginPromptText.style.opacity = '1';
            }
        }
    };

    const bookNowButtons = document.querySelectorAll('.appoint-btn, .accordion-inner .primary-btn, #book-now-msg-btn');
    bookNowButtons.forEach(button => {
        button.addEventListener('click', openAppointmentModal);
    });

    closeAptModal.addEventListener('click', () => {
        appointmentModal.style.display = 'none';
    });

    const updateDateUI = () => {
        dateContainer.innerHTML = '';
        if (selectedDates.length === 3) {
            const tag = document.createElement('div');
            tag.className = 'date-tag';
            tag.innerHTML = `${formatDateRange(selectedDates)} <span data-index="0">&times;</span>`;
            dateContainer.appendChild(tag);
        }
    };

    const setSelectedDateRange = (date) => {
        if (!date) return;
        selectedDates = [date, addDays(date, 1), addDays(date, 2)];
        updateDateUI();
    };

    addDateBtn.addEventListener('click', () => {
        const val = dateInput.value;
        if (!val) return;
        setSelectedDateRange(val);
    });

    dateInput.addEventListener('change', () => {
        setSelectedDateRange(dateInput.value);
    });

    dateContainer.addEventListener('click', (e) => {
        if (e.target.tagName === 'SPAN') {
            selectedDates = [];
            updateDateUI();
        }
    });

    const saveAppointmentReviewRequest = (appointmentId, updates) => {
        const appointments = getAppointments().map(appointment => {
            if (formatAppointmentId(appointment.id) !== formatAppointmentId(appointmentId)) return appointment;
            return {
                ...appointment,
                ...updates,
                status: normalizeRecordStatus(appointment.status)
            };
        });
        saveAppointments(appointments);
        renderAppointments();
    };

    const openRescheduleModal = () => {
        if (!activeAppointmentId || !rescheduleModal) return;
        appointmentDetailModal.style.display = 'none';
        rescheduleForm.reset();
        rescheduleDatePreview.innerHTML = '';
        rescheduleModal.style.display = 'flex';
    };

    const closeReschedule = () => {
        if (rescheduleModal) rescheduleModal.style.display = 'none';
    };

    document.querySelector('.appointment-detail-actions .reschedule').addEventListener('click', openRescheduleModal);
    document.querySelector('.appointment-detail-actions .cancel').addEventListener('click', async () => {
        if (!activeAppointmentId) return;
        if (!confirm('Are you sure?')) return;

        saveAppointmentReviewRequest(activeAppointmentId, {
            reviewRequest: 'cancel'
        });

        alert('Cancel request submitted for admin review.');
        appointmentDetailModal.style.display = 'none';
    });

    if (closeRescheduleModal) {
        closeRescheduleModal.addEventListener('click', closeReschedule);
    }

    if (rescheduleDate) {
        rescheduleDate.addEventListener('change', () => {
            const dates = [rescheduleDate.value, addDays(rescheduleDate.value, 1), addDays(rescheduleDate.value, 2)];
            rescheduleDatePreview.innerHTML = rescheduleDate.value
                ? `<div class="date-tag">${formatDateRange(dates)}</div>`
                : '';
        });
    }

    if (rescheduleForm) {
        rescheduleForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!activeAppointmentId || !rescheduleDate.value) return;

            const dates = [rescheduleDate.value, addDays(rescheduleDate.value, 1), addDays(rescheduleDate.value, 2)];
            const dateRange = formatDateRange(dates);
            saveAppointmentReviewRequest(activeAppointmentId, {
                dates,
                dateRange,
                time: rescheduleTime.value,
                location: rescheduleLocation.value,
                reviewRequest: 'reschedule'
            });

            alert('Successfully rescheduled.');
            closeReschedule();
        });
    }

    aptForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const currentUser = getCurrentUser();
        if (!currentUser || !currentUser.UserID) {
            alert("Please log in before submitting an appointment request.");
            appointmentModal.style.display = 'none';
            authModal.style.display = 'flex';
            loginContainer.style.display = 'block';
            signupContainer.style.display = 'none';
            return;
        }

        if (selectedDates.length !== 3) {
            alert("Please select a preferred appointment date before submitting.");
            return;
        }

        if (!aptIdFile.files || aptIdFile.files.length === 0) {
            alert("Please upload your Proof of Identity before submitting the request.");
            return;
        }

        const appointmentId = `APT-${Date.now()}`;
        const savedAppointment = {
            success: true,
            appointmentId
        };

        const dateRange = formatDateRange(selectedDates);
        const appointment = {
            id: savedAppointment.appointmentId || Date.now(),
            userId: currentUser.UserID,
            username: getUserName(currentUser),
            fullName: aptName.value,
            name: aptName.value,
            email: aptEmail.value,
            contactNo: aptPhone.value,
            dates: [...selectedDates],
            dateRange,
            time: aptTime.value,
            location: aptOffice.value,
            purpose: aptService.value,
            request: `Preferred dates: ${dateRange}`,
            submittedAt: new Date().toISOString(),
            status: 'Pending'
        };
        const appointments = getAppointments();
        appointments.unshift(appointment);
        saveAppointments(appointments);
        renderAppointments();

        alert("Appointment Request Submitted Successfully!");
        aptForm.reset();

        const idFileList = document.getElementById('id-file-list');
        if (idFileList) idFileList.innerHTML = '';

        selectedDates = [];
        updateDateUI();
        appointmentModal.style.display = 'none';
    });

    window.addEventListener('click', (e) => {
        if (e.target === appointmentModal) {
            appointmentModal.style.display = 'none';
        }

        if (e.target === appointmentDetailModal) {
            appointmentDetailModal.style.display = 'none';
        }

        if (e.target === rescheduleModal) {
            closeReschedule();
        }
    });

    // upload setup
    const setupModernUpload = (boxId, inputId, listId) => {
        const box = document.getElementById(boxId);
        const input = document.getElementById(inputId);
        const list = document.getElementById(listId);

        if (!box || !input) return;

        box.addEventListener('click', () => input.click());

        ['dragover', 'dragleave', 'drop'].forEach(evt => {
            box.addEventListener(evt, (e) => {
                e.preventDefault();
                if (evt === 'dragover') box.classList.add('drag-over');
                else box.classList.remove('drag-over');
            });
        });

        const handleFiles = (files) => {
            list.innerHTML = '';
            Array.from(files).forEach(file => {
                const item = document.createElement('div');
                item.className = 'file-preview-item';
                item.innerHTML = `<span><i class="fa-solid fa-file"></i> ${file.name}</span><span class="remove-file-btn">&times;</span>`;
                list.appendChild(item);

                item.querySelector('.remove-file-btn').onclick = (e) => {
                    e.stopPropagation();
                    item.remove();
                };
            });
        };

        input.addEventListener('change', () => handleFiles(input.files));
        box.addEventListener('drop', (e) => {
            input.files = e.dataTransfer.files;
            handleFiles(e.dataTransfer.files);
        });
    };

    setupModernUpload('id-upload-box', 'apt-id-file', 'id-file-list');

    const aptIdType = document.getElementById('apt-id-type');
    const idUploadContainer = document.getElementById('id-upload-container');

    if (aptIdType) {
        aptIdType.addEventListener('change', () => {
            idUploadContainer.style.display = aptIdType.value ? 'block' : 'none';
        });
    }
});
