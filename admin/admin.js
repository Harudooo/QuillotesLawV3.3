(() => {
    const adminSessionKey = 'quillotes_admin_session';
    const localAppointmentsKey = 'quillotes_appointments';
    const adminServicesKey = 'quillotes_admin_services';
    const adminTrashKey = 'quillotes_admin_trash_appointments';

    const normalizeEmail = (value) => String(value || '').trim().toLowerCase();
    const isLoggedIn = () => localStorage.getItem(adminSessionKey) === 'true';
    const isDashboardPage = window.location.pathname.endsWith('/dashboard.html');

    const escapeHTML = (value) => String(value || '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));

    const formatDate = (dateStr) => {
        if (!dateStr) return 'Not provided';
        const date = new Date(dateStr);
        if (Number.isNaN(date.getTime())) return dateStr;
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric'
        });
    };

    const formatLongDate = (date) => date.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
    });

    const getDateOptions = (dateRange) => {
        const value = String(dateRange || '').trim();
        const sameMonthMatch = value.match(/^([A-Za-z]+)\s+(\d{1,2})\u2013(\d{1,2}),\s+(\d{4})$/);
        const crossMonthMatch = value.match(/^([A-Za-z]+)\s+(\d{1,2})\u2013([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})$/);
        const crossYearMatch = value.match(/^([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})\u2013([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})$/);

        let startDate;
        let endDate;

        if (sameMonthMatch) {
            const [, monthName, firstDay, lastDay, year] = sameMonthMatch;
            const monthIndex = new Date(`${monthName} 1, ${year}`).getMonth();
            startDate = new Date(Number(year), monthIndex, Number(firstDay));
            endDate = new Date(Number(year), monthIndex, Number(lastDay));
        } else if (crossMonthMatch) {
            const [, firstMonth, firstDay, lastMonth, lastDay, year] = crossMonthMatch;
            startDate = new Date(Number(year), new Date(`${firstMonth} 1, ${year}`).getMonth(), Number(firstDay));
            endDate = new Date(Number(year), new Date(`${lastMonth} 1, ${year}`).getMonth(), Number(lastDay));
        } else if (crossYearMatch) {
            const [, firstMonth, firstDay, firstYear, lastMonth, lastDay, lastYear] = crossYearMatch;
            startDate = new Date(Number(firstYear), new Date(`${firstMonth} 1, ${firstYear}`).getMonth(), Number(firstDay));
            endDate = new Date(Number(lastYear), new Date(`${lastMonth} 1, ${lastYear}`).getMonth(), Number(lastDay));
        } else {
            return value ? [value] : [];
        }

        const options = [];
        for (const date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
            options.push(formatLongDate(new Date(date)));
        }

        return options;
    };

    const formatDateTime = (dateStr) => {
        if (!dateStr) return 'Not provided';
        const date = new Date(dateStr);
        if (Number.isNaN(date.getTime())) return dateStr;
        return date.toLocaleString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit'
        });
    };

    const formatTime = (timeStr) => {
        if (!timeStr) return 'Not provided';
        const [hourValue, minuteValue = '00'] = String(timeStr).split(':');
        let hour = Number(hourValue);
        if (Number.isNaN(hour)) return timeStr;
        const period = hour >= 12 ? 'PM' : 'AM';
        hour = hour % 12 || 12;
        return `${hour}:${minuteValue.padStart(2, '0')} ${period}`;
    };

    const getLocalAppointments = () => {
        try {
            return JSON.parse(localStorage.getItem(localAppointmentsKey) || '[]');
        } catch (error) {
            return [];
        }
    };

    const saveLocalAppointments = (appointments) => {
        localStorage.setItem(localAppointmentsKey, JSON.stringify(appointments));
    };

    const getTrashIds = () => {
        try {
            return JSON.parse(localStorage.getItem(adminTrashKey) || '[]');
        } catch (error) {
            return [];
        }
    };

    const saveTrashIds = (trashIds) => {
        localStorage.setItem(adminTrashKey, JSON.stringify([...new Set(trashIds)]));
    };

    const normalizeAppointment = (appointment) => ({
        id: appointment.id || appointment.appointmentId || '',
        username: appointment.username || '',
        fullName: appointment.fullName || appointment.name || appointment.username || 'Unknown Client',
        email: appointment.email || '',
        contactNo: appointment.contactNo || appointment.phone || '',
        dates: Array.isArray(appointment.dates) ? appointment.dates : [appointment.date].filter(Boolean),
        dateRange: appointment.dateRange || appointment.prefDates || (Array.isArray(appointment.dates) ? appointment.dates.join(', ') : appointment.date || ''),
        date: appointment.date || (Array.isArray(appointment.dates) ? appointment.dates[0] : ''),
        time: appointment.time || '',
        purpose: appointment.purpose || 'No purpose provided',
        location: appointment.location || appointment.office || '',
        notes: appointment.notes || appointment.request || '',
        status: appointment.status === 'Confirmed'
            ? 'Approved'
            : (appointment.status === 'Under Review' ? 'Pending' : (appointment.status || 'Pending')),
        submittedAt: appointment.submittedAt || appointment.date || ''
    });

    if (isDashboardPage && !isLoggedIn()) {
        window.location.href = '../index.html';
        return;
    }

    if (!isDashboardPage) return;

    const appointmentsTab = document.getElementById('admin-appointments-tab');
    const servicesTab = document.getElementById('admin-services-tab');
    const appointmentsPage = document.getElementById('admin-appointments-page');
    const servicesPage = document.getElementById('admin-services-page');
    const appointmentsList = document.getElementById('admin-appointments-list');
    const emptyState = document.getElementById('admin-empty-state');
    const searchInput = document.getElementById('admin-search-input');
    const statusFilter = document.getElementById('admin-status-filter');
    const trashFilter = document.getElementById('admin-trash-filter');
    const logoutButton = document.getElementById('admin-logout');
    const detailModal = document.getElementById('admin-appointment-modal');
    const detailContent = document.getElementById('admin-modal-content');
    const detailClose = document.getElementById('admin-modal-close');
    const toast = document.getElementById('admin-toast');
    const confirmModal = document.getElementById('admin-confirm-modal');
    const confirmClose = document.getElementById('admin-confirm-close');
    const confirmCancel = document.getElementById('admin-confirm-cancel');
    const confirmAccept = document.getElementById('admin-confirm-accept');
    const confirmTitle = document.getElementById('admin-confirm-title');
    const confirmMessage = document.getElementById('admin-confirm-message');
    const addServiceTrigger = document.getElementById('add-service-trigger');
    const servicesList = document.getElementById('admin-services-list');
    const servicesEmpty = document.getElementById('admin-services-empty');
    const serviceModal = document.getElementById('admin-service-modal');
    const serviceClose = document.getElementById('admin-service-close');
    const serviceForm = document.getElementById('admin-service-form');
    const serviceModalTitle = document.getElementById('admin-service-modal-title');
    const serviceIdInput = document.getElementById('admin-service-id');
    const serviceTitleInput = document.getElementById('admin-service-title');
    const serviceDescriptionInput = document.getElementById('admin-service-description');
    let appointments = [];
    let services = [];
    let pendingStatusUpdate = null;
    let showingTrash = false;
    let toastTimer;

    const showToast = (message) => {
        toast.textContent = message;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
    };

    const closeDetailModal = () => {
        detailModal.style.display = 'none';
    };

    const closeConfirmModal = () => {
        pendingStatusUpdate = null;
        confirmModal.style.display = 'none';
    };

    const closeServiceModal = () => {
        serviceModal.style.display = 'none';
        serviceForm.reset();
        serviceIdInput.value = '';
    };

    const getServices = () => {
        try {
            return JSON.parse(localStorage.getItem(adminServicesKey) || '[]');
        } catch (error) {
            return [];
        }
    };

    const saveServices = () => {
        localStorage.setItem(adminServicesKey, JSON.stringify(services));
    };

    const switchAdminPage = (pageName) => {
        const showingServices = pageName === 'services';
        appointmentsPage.style.display = showingServices ? 'none' : 'block';
        servicesPage.style.display = showingServices ? 'block' : 'none';
        appointmentsTab.classList.toggle('active', !showingServices);
        servicesTab.classList.toggle('active', showingServices);
    };

    const getVisibleAppointments = () => {
        const query = normalizeEmail(searchInput.value);
        const selectedStatus = statusFilter.value;
        const trashIds = new Set(getTrashIds());

        return appointments.filter((appointment) => {
            const isDeleted = trashIds.has(appointment.id);
            const searchable = [
                appointment.fullName,
                appointment.email,
                appointment.contactNo,
                appointment.purpose,
                appointment.status,
                appointment.id
            ].join(' ').toLowerCase();

            return (!query || searchable.includes(query)) &&
                (showingTrash || !selectedStatus || appointment.status === selectedStatus) &&
                (showingTrash ? isDeleted : !isDeleted);
        });
    };

    const renderAppointments = () => {
        const visibleAppointments = getVisibleAppointments();
        emptyState.style.display = visibleAppointments.length ? 'none' : 'block';
        emptyState.textContent = showingTrash
            ? 'No deleted appointments found.'
            : 'No appointment requests found.';

        appointmentsList.innerHTML = visibleAppointments.map((appointment) => {
            const statusClass = appointment.status.toLowerCase().replace(/\s+/g, '-');

            return `
                <article
                    class="admin-appointment-row"
                    role="button"
                    tabindex="0"
                    data-id="${escapeHTML(appointment.id)}"
                >
                    <div class="admin-row-main">
                        <h3>${escapeHTML(appointment.fullName)}</h3>
                        <p>${escapeHTML(appointment.purpose)}</p>
                        <div class="admin-row-meta">
                            <span class="appointment-date">${escapeHTML(formatDate(appointment.submittedAt))}</span>
                        </div>
                    </div>
                    <div class="admin-status-actions" aria-label="Current status">
                        <span class="status ${statusClass}">${escapeHTML(appointment.status)}</span>
                        <div class="admin-row-menu">
                            <button class="admin-menu-trigger" type="button" data-action="menu" data-id="${escapeHTML(appointment.id)}" aria-label="Appointment actions">
                                &#8942;
                            </button>
                            <div class="admin-row-menu-list">
                                ${showingTrash
                                    ? `<button type="button" data-action="undo" data-id="${escapeHTML(appointment.id)}">Undo</button>`
                                    : `<button type="button" data-action="delete" data-id="${escapeHTML(appointment.id)}">Delete</button>`
                                }
                            </div>
                        </div>
                    </div>
                </article>
            `;
        }).join('');
    };

    const renderServices = () => {
        servicesEmpty.style.display = services.length ? 'none' : 'block';
        servicesList.innerHTML = services.map((service) => `
            <div class="accordion-item admin-service-item admin-service-card" data-id="${escapeHTML(service.id)}">
                <div class="accordion-header admin-service-card-header">
                    ${escapeHTML(service.title)}
                </div>

                <div class="accordion-inner admin-service-card-body">
                    <p>${escapeHTML(service.description)}</p>

                    <div class="admin-service-actions">
                        <button class="secondary-btn admin-service-edit" type="button" data-action="edit" data-id="${escapeHTML(service.id)}">
                            Edit
                        </button>
                        <button class="admin-status-btn rejected admin-service-delete" type="button" data-action="delete" data-id="${escapeHTML(service.id)}">
                            Delete
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    };

    const openServiceModal = (service = null) => {
        serviceModalTitle.textContent = service ? 'Edit Services' : 'Add Services';
        serviceIdInput.value = service ? service.id : '';
        serviceTitleInput.value = service ? service.title : '';
        serviceDescriptionInput.value = service ? service.description : '';
        serviceModal.style.display = 'flex';
        serviceTitleInput.focus();
    };

    const openDetails = (appointmentId) => {
        const appointment = appointments.find((item) => item.id === appointmentId);
        if (!appointment) return;

        const dateRange = appointment.dateRange || (appointment.dates.length ? appointment.dates.map(formatDate).join(', ') : 'Not provided');
        const dateOptions = getDateOptions(dateRange);
        const detailRows = [
            ['Full Name', appointment.fullName],
            ['Email Address', appointment.email || 'Not provided'],
            ['Contact Number', appointment.contactNo || 'Not provided'],
            ['Appointment Date', `
                <div class="admin-date-choice">
                    <span>${escapeHTML(dateRange)}</span>
                    <select id="admin-final-date-select" aria-label="Select final appointment date">
                        ${dateOptions.map((date) => `<option value="${escapeHTML(date)}">${escapeHTML(date)}</option>`).join('')}
                    </select>
                </div>
            `],
            ['Appointment Time', formatTime(appointment.time)],
            ['Appointment Office', appointment.location || 'Not provided'],
            ['Purpose', appointment.purpose],
            ['Date Submitted', formatDateTime(appointment.submittedAt)]
        ];

        detailContent.innerHTML = `
            <div class="appointment-reference-number">
                <span>Username</span>
                <strong>${escapeHTML(appointment.username)}</strong>
            </div>
            <div class="appointment-reference-number">
                <span>Reference No.</span>
                <strong>${escapeHTML(appointment.id)}</strong>
            </div>
            <div class="appointment-detail-group">
                <h3>Details</h3>
                <div class="admin-detail-grid">
                    ${detailRows.map(([label, value]) => `
                        <div class="appointment-detail-line">
                            <span>${escapeHTML(label)}:</span>
                            <strong>${label === 'Appointment Date' ? value : escapeHTML(value)}</strong>
                        </div>
                    `).join('')}
                </div>
            </div>
            <div class="appointment-request-block">
                <h3>Decision</h3>
                <div class="appointment-detail-actions">
                    <button class="reschedule" type="button" id="admin-confirm-appointment">Confirm</button>
                    <button class="cancel" type="button" id="admin-cancel-appointment">Cancel</button>
                </div>
            </div>
        `;
        detailModal.style.display = 'flex';
    };

    const persistLocalStatus = (appointmentId, status, finalDate = '') => {
        const localAppointments = getLocalAppointments();
        const updated = localAppointments.map((appointment) => {
            const id = appointment.id || appointment.appointmentId;
            return id === appointmentId
                ? { ...appointment, status, ...(finalDate ? { dateRange: finalDate, dates: [finalDate] } : {}) }
                : appointment;
        });
        saveLocalAppointments(updated);
    };

    const applyStatusUpdate = (appointmentId, status, finalDate = '') => {
        const appointment = appointments.find((item) => item.id === appointmentId);
        if (!appointment) return;

        appointment.status = status;
        if (finalDate) {
            appointment.dateRange = finalDate;
            appointment.dates = [finalDate];
        }
        persistLocalStatus(appointmentId, status, finalDate);
        renderAppointments();

        showToast(`Appointment marked as ${status}.`);
    };

    const requestStatusUpdate = (appointmentId, status, finalDate = '') => {
        pendingStatusUpdate = { appointmentId, status, finalDate };
        confirmTitle.textContent = 'Confirm Decision';
        confirmMessage.textContent = status === 'Approved'
            ? 'Are you sure you want to approve this appointment?'
            : 'Are you sure you want to cancel this appointment?';
        confirmModal.style.display = 'flex';
    };

    const moveAppointmentToTrash = (appointmentId) => {
        saveTrashIds([...getTrashIds(), appointmentId]);
        renderAppointments();
        showToast('Appointment moved to Trash.');
    };

    const restoreAppointmentFromTrash = (appointmentId) => {
        saveTrashIds(getTrashIds().filter(id => id !== appointmentId));
        renderAppointments();
        showToast('Appointment restored.');
    };

    const loadAppointments = () => {
        const byId = new Map();
        getLocalAppointments().map(normalizeAppointment).forEach((appointment) => {
            if (appointment.id) byId.set(appointment.id, appointment);
        });

        appointments = [...byId.values()];
        renderAppointments();
    };

    appointmentsList.addEventListener('click', (event) => {
        const menuTrigger = event.target.closest('[data-action="menu"]');
        if (menuTrigger) {
            event.stopPropagation();
            const menu = menuTrigger.closest('.admin-row-menu');
            document.querySelectorAll('.admin-row-menu.show').forEach((openMenu) => {
                if (openMenu !== menu) openMenu.classList.remove('show');
            });
            menu.classList.toggle('show');
            return;
        }

        const deleteButton = event.target.closest('[data-action="delete"]');
        if (deleteButton) {
            event.stopPropagation();
            moveAppointmentToTrash(deleteButton.dataset.id);
            return;
        }

        const undoButton = event.target.closest('[data-action="undo"]');
        if (undoButton) {
            event.stopPropagation();
            restoreAppointmentFromTrash(undoButton.dataset.id);
            return;
        }

        const row = event.target.closest('.admin-appointment-row');
        if (row) openDetails(row.dataset.id);
    });

    appointmentsList.addEventListener('keydown', (event) => {
        const row = event.target.closest('.admin-appointment-row');
        if (!row || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        openDetails(row.dataset.id);
    });

    searchInput.addEventListener('input', renderAppointments);
    statusFilter.addEventListener('change', renderAppointments);
    trashFilter.addEventListener('click', () => {
        showingTrash = !showingTrash;
        trashFilter.classList.toggle('active', showingTrash);
        renderAppointments();
    });
    appointmentsTab.addEventListener('click', () => switchAdminPage('appointments'));
    servicesTab.addEventListener('click', () => switchAdminPage('services'));
    detailClose.addEventListener('click', closeDetailModal);
    confirmClose.addEventListener('click', closeConfirmModal);
    confirmCancel.addEventListener('click', closeConfirmModal);
    confirmAccept.addEventListener('click', () => {
        if (pendingStatusUpdate) {
            applyStatusUpdate(pendingStatusUpdate.appointmentId, pendingStatusUpdate.status, pendingStatusUpdate.finalDate);
        }
        closeConfirmModal();
    });

    detailContent.addEventListener('click', (event) => {
        const confirmButton = event.target.closest('#admin-confirm-appointment');
        const cancelButton = event.target.closest('#admin-cancel-appointment');
        if (!confirmButton && !cancelButton) return;

        const referenceNumber = detailContent.querySelector('.appointment-reference-number:nth-child(2) strong');
        const appointmentId = referenceNumber ? referenceNumber.textContent.trim() : '';
        const finalDateSelect = detailContent.querySelector('#admin-final-date-select');
        const finalDate = finalDateSelect ? finalDateSelect.value : '';
        requestStatusUpdate(appointmentId, confirmButton ? 'Approved' : 'Cancelled', confirmButton ? finalDate : '');
    });

    addServiceTrigger.addEventListener('click', () => openServiceModal());

    servicesList.addEventListener('click', (event) => {
        const actionButton = event.target.closest('[data-action]');
        if (actionButton) {
            const service = services.find((item) => item.id === actionButton.dataset.id);
            if (!service) return;

            if (actionButton.dataset.action === 'edit') {
                openServiceModal(service);
                return;
            }

            if (actionButton.dataset.action === 'delete') {
                services = services.filter((item) => item.id !== service.id);
                saveServices();
                renderServices();
                showToast('Service deleted.');
            }

            return;
        }

    });

    serviceForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const serviceId = serviceIdInput.value || `service-${Date.now()}`;
        const existingService = services.find((service) => service.id === serviceId);
        const service = {
            id: serviceId,
            title: serviceTitleInput.value.trim(),
            description: serviceDescriptionInput.value.trim()
        };

        if (existingService) {
            services = services.map((item) => item.id === serviceId ? service : item);
            showToast('Service updated.');
        } else {
            services.unshift(service);
            showToast('Service added.');
        }

        saveServices();
        renderServices();
        closeServiceModal();
    });

    serviceClose.addEventListener('click', closeServiceModal);

    window.addEventListener('click', (event) => {
        if (event.target === detailModal) closeDetailModal();
        if (event.target === confirmModal) closeConfirmModal();
        if (event.target === serviceModal) closeServiceModal();
        if (!event.target.closest('.admin-row-menu')) {
            document.querySelectorAll('.admin-row-menu.show').forEach((menu) => menu.classList.remove('show'));
        }
    });

    logoutButton.addEventListener('click', () => {
        localStorage.removeItem(adminSessionKey);
        window.location.href = '../index.html';
    });

    services = getServices();
    renderServices();
    loadAppointments();
    window.addEventListener('storage', (event) => {
        if (event.key === localAppointmentsKey || event.key === adminTrashKey) {
            loadAppointments();
        }
    });
    window.addEventListener('focus', loadAppointments);
    setInterval(loadAppointments, 10000);
})();
