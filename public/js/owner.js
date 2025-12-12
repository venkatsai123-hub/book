// Owner Dashboard
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    const token = getToken();
    const user = getUser();

    if (!token || !user || user.role !== 'salon_owner') {
        window.location.href = '/login.html';
        return;
    }

    // UI Elements
    const loadingState = document.getElementById('loadingState');
    const bookingsList = document.getElementById('bookingsList');
    const emptyState = document.getElementById('emptyState');
    const statusFilter = document.getElementById('statusFilter');
    const dateFilter = document.getElementById('dateFilter');
    const logoutBtn = document.getElementById('logoutBtn');

    // Set user info
    document.getElementById('ownerName').textContent = user.name;

    // Set today's date as default
    const today = new Date().toISOString().split('T')[0];
    dateFilter.value = today;

    // Load bookings
    loadBookings();

    // Event listeners
    statusFilter.addEventListener('change', loadBookings);
    dateFilter.addEventListener('change', loadBookings);
    logoutBtn.addEventListener('click', logout);

    async function loadBookings() {
        loadingState.style.display = 'flex';
        bookingsList.style.display = 'none';
        emptyState.style.display = 'none';

        const status = statusFilter.value;
        const date = dateFilter.value;

        try {
            let query = '?';
            if (status !== 'all') query += `status=${status}&`;
            if (date) query += `date=${date}`;

            const data = await apiRequest(`/owner/bookings${query}`);

            // Update stats
            document.getElementById('statToday').textContent = data.todayCount;
            document.getElementById('statPending').textContent = data.stats.pending || 0;
            document.getElementById('statConfirmed').textContent = data.stats.confirmed || 0;
            document.getElementById('statCompleted').textContent = data.stats.completed || 0;

            // Update salon name
            if (data.bookings.length > 0 || user.salonId) {
                fetchSalonName();
            }

            displayBookings(data.bookings);

        } catch (error) {
            console.error('Error loading bookings:', error);
            loadingState.style.display = 'none';
            emptyState.style.display = 'block';
        }
    }

    async function fetchSalonName() {
        try {
            const data = await apiRequest('/owner/salon');
            if (data.salon) {
                document.getElementById('salonName').textContent = data.salon.name;
            }
        } catch (e) { }
    }

    function displayBookings(bookings) {
        loadingState.style.display = 'none';

        if (bookings.length === 0) {
            bookingsList.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        bookingsList.style.display = 'flex';

        bookingsList.innerHTML = bookings.map(booking => `
            <div class="glass-card booking-item" data-id="${booking.id}">
                <div class="booking-info">
                    <h4>${booking.customer_name}</h4>
                    <div class="booking-details">
                        <span>📱 ${booking.customer_phone}</span>
                        <span>✂️ ${booking.service_name}</span>
                        <span>💰 ₹${booking.service_price}</span>
                        <span>📅 ${formatDate(booking.date)}</span>
                        <span>🕐 ${formatTime(booking.start_time)}</span>
                    </div>
                </div>
                <div class="booking-actions">
                    <span class="status-badge ${getStatusClass(booking.status)}">${booking.status}</span>
                    ${getActionButtons(booking)}
                </div>
            </div>
        `).join('');

        // Add action handlers
        bookingsList.querySelectorAll('[data-action]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const bookingId = btn.closest('.booking-item').dataset.id;
                const newStatus = btn.dataset.action;
                await updateBookingStatus(bookingId, newStatus);
            });
        });
    }

    function getActionButtons(booking) {
        switch (booking.status) {
            case 'pending':
                return `
                    <button class="btn btn-sm btn-primary" data-action="confirmed">Confirm</button>
                    <button class="btn btn-sm btn-secondary" data-action="cancelled">Cancel</button>
                `;
            case 'confirmed':
                return `
                    <button class="btn btn-sm btn-primary" data-action="completed">Complete</button>
                    <button class="btn btn-sm btn-secondary" data-action="cancelled">Cancel</button>
                `;
            default:
                return '';
        }
    }

    async function updateBookingStatus(id, status) {
        try {
            await apiRequest(`/owner/bookings/${id}`, {
                method: 'PATCH',
                body: JSON.stringify({ status })
            });

            loadBookings();

        } catch (error) {
            console.error('Error updating booking:', error);
            alert('Failed to update booking status');
        }
    }
});
