// Admin Dashboard
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication
    const token = getToken();
    const user = getUser();

    if (!token || !user || user.role !== 'admin') {
        window.location.href = '/login.html';
        return;
    }

    // UI Elements
    const loadingState = document.getElementById('loadingState');
    const adminContent = document.getElementById('adminContent');
    const logoutBtn = document.getElementById('logoutBtn');

    // Event listeners
    logoutBtn.addEventListener('click', logout);

    // Load data
    loadAdminData();

    async function loadAdminData() {
        try {
            const data = await apiRequest('/admin/overview');

            // Update stats
            document.getElementById('statSalons').textContent = data.stats.totalSalons;
            document.getElementById('statBookings').textContent = data.stats.totalBookings;
            document.getElementById('statUsers').textContent = data.stats.totalUsers;
            document.getElementById('statToday').textContent = data.stats.todayBookings;

            // Display tables
            displaySalons(data.salons);
            displayBookings(data.recentBookings);

            loadingState.style.display = 'none';
            adminContent.style.display = 'block';

        } catch (error) {
            console.error('Error loading admin data:', error);
            loadingState.innerHTML = `
                <div class="empty-state">
                    <div class="icon">⚠️</div>
                    <h3>Error loading data</h3>
                    <p>${error.message}</p>
                </div>
            `;
        }
    }

    function displaySalons(salons) {
        const tbody = document.querySelector('#salonsTable tbody');

        tbody.innerHTML = salons.map(salon => `
            <tr>
                <td>
                    <strong>${salon.name}</strong>
                    <div style="font-size: 0.8125rem; color: var(--text-muted);">${salon.locality}</div>
                </td>
                <td>${salon.city}</td>
                <td>
                    ${salon.owner_name || 'N/A'}
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${salon.owner_email || ''}</div>
                </td>
                <td>⭐ ${salon.rating.toFixed(1)}</td>
                <td>${salon.booking_count}</td>
            </tr>
        `).join('');
    }

    function displayBookings(bookings) {
        const tbody = document.querySelector('#bookingsTable tbody');

        if (bookings.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 40px; color: var(--text-muted);">
                        No bookings yet
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = bookings.map(booking => `
            <tr>
                <td>#${String(booking.id).padStart(6, '0')}</td>
                <td>
                    <strong>${booking.customer_name}</strong>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${booking.customer_phone}</div>
                </td>
                <td>
                    ${booking.salon_name}
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${booking.salon_city}</div>
                </td>
                <td>${booking.service_name}</td>
                <td>
                    ${formatDate(booking.date)}
                    <div style="font-size: 0.75rem; color: var(--text-muted);">${formatTime(booking.start_time)}</div>
                </td>
                <td>₹${booking.service_price}</td>
                <td><span class="status-badge ${getStatusClass(booking.status)}">${booking.status}</span></td>
            </tr>
        `).join('');
    }
});
