// Salon Detail & Booking Page
document.addEventListener('DOMContentLoaded', () => {
    const loadingState = document.getElementById('loadingState');
    const salonContent = document.getElementById('salonContent');
    const errorState = document.getElementById('errorState');

    // Get salon ID from URL
    const params = new URLSearchParams(window.location.search);
    const salonId = params.get('id');

    if (!salonId) {
        showError();
        return;
    }

    // State
    let salonData = null;
    let selectedService = null;
    let selectedDate = null;
    let selectedSlot = null;

    // Load salon details
    loadSalon(salonId);

    async function loadSalon(id, date = null) {
        try {
            const query = date ? `?date=${date}` : '';
            const data = await apiRequest(`/salons/${id}${query}`);
            salonData = data;

            loadingState.style.display = 'none';
            salonContent.style.display = 'block';

            displaySalon(data);
            displayServices(data.services);
            displayDates(data.availableDates);
            displaySlots(data.timeSlots);

            // Set default date
            if (data.availableDates.length > 0 && !selectedDate) {
                selectedDate = data.selectedDate || data.availableDates[0].date;
            }

        } catch (error) {
            console.error('Error loading salon:', error);
            showError();
        }
    }

    function showError() {
        loadingState.style.display = 'none';
        salonContent.style.display = 'none';
        errorState.style.display = 'block';
    }

    function displaySalon(data) {
        const salon = data.salon;
        document.getElementById('salonImage').style.backgroundImage =
            `url('${salon.image_url || 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800'}')`;
        document.getElementById('salonName').textContent = salon.name;
        document.getElementById('salonAddress').textContent = `${salon.locality}, ${salon.city}`;
        document.getElementById('salonRating').innerHTML = `⭐ ${salon.rating.toFixed(1)}`;
        document.getElementById('salonHours').textContent = `🕐 ${salon.opening_hours || '9 AM - 8 PM'}`;
        document.getElementById('salonDescription').textContent = salon.description || '';

        document.title = `${salon.name} - BOOK YOUR STYLE`;
    }

    function displayServices(services) {
        const container = document.getElementById('servicesList');

        // Group by category
        const grouped = {};
        services.forEach(service => {
            const cat = service.category || 'Other';
            if (!grouped[cat]) grouped[cat] = [];
            grouped[cat].push(service);
        });

        container.innerHTML = Object.entries(grouped).map(([category, items]) => `
            <div style="margin-bottom: 16px;">
                <p style="color: var(--text-muted); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">
                    ${category}
                </p>
                ${items.map(service => `
                    <div class="service-item" data-id="${service.id}" data-price="${service.price}" data-name="${service.name}" data-duration="${service.duration_minutes}">
                        <div class="service-info">
                            <h4>${service.name}</h4>
                            <p>${service.description || ''}</p>
                        </div>
                        <div class="service-price">
                            <div class="price">₹${service.price}</div>
                            <div class="duration">${service.duration_minutes} min</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `).join('');

        // Add click handlers
        container.querySelectorAll('.service-item').forEach(item => {
            item.addEventListener('click', () => {
                container.querySelectorAll('.service-item').forEach(i => i.classList.remove('selected'));
                item.classList.add('selected');
                selectedService = {
                    id: parseInt(item.dataset.id),
                    name: item.dataset.name,
                    price: parseFloat(item.dataset.price),
                    duration: parseInt(item.dataset.duration)
                };
                updateSummary();
            });
        });
    }

    function displayDates(dates) {
        const container = document.getElementById('datePicker');

        container.innerHTML = dates.map((d, index) => {
            const dateObj = new Date(d.date);
            const isSelected = d.date === selectedDate || (index === 0 && !selectedDate);

            return `
                <div class="date-item ${isSelected ? 'selected' : ''}" data-date="${d.date}">
                    <div class="day">${getDayName(d.date)}</div>
                    <div class="date">${getDateNum(d.date)}</div>
                </div>
            `;
        }).join('');

        // Add click handlers
        container.querySelectorAll('.date-item').forEach(item => {
            item.addEventListener('click', () => {
                container.querySelectorAll('.date-item').forEach(i => i.classList.remove('selected'));
                item.classList.add('selected');
                selectedDate = item.dataset.date;
                selectedSlot = null;
                loadSalon(salonId, selectedDate);
                updateSummary();
            });
        });

        // Set initial date
        if (!selectedDate && dates.length > 0) {
            selectedDate = dates[0].date;
        }
    }

    function displaySlots(slots) {
        const container = document.getElementById('slotsGrid');
        const emptyState = document.getElementById('slotsEmpty');
        const loadingSlots = document.getElementById('slotsLoading');

        loadingSlots.style.display = 'none';

        if (slots.length === 0) {
            container.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        container.style.display = 'grid';

        container.innerHTML = slots.map(slot => `
            <div class="slot" data-id="${slot.id}" data-start="${slot.start_time}" data-end="${slot.end_time}">
                ${formatTime(slot.start_time)}
            </div>
        `).join('');

        // Add click handlers
        container.querySelectorAll('.slot').forEach(item => {
            item.addEventListener('click', () => {
                container.querySelectorAll('.slot').forEach(i => i.classList.remove('selected'));
                item.classList.add('selected');
                selectedSlot = {
                    id: parseInt(item.dataset.id),
                    start: item.dataset.start,
                    end: item.dataset.end
                };
                updateSummary();
            });
        });
    }

    function updateSummary() {
        const summaryDiv = document.getElementById('bookingSummary');
        const bookBtn = document.getElementById('bookBtn');

        if (selectedService) {
            document.getElementById('summaryService').textContent = selectedService.name;
            document.getElementById('summaryPrice').textContent = `₹${selectedService.price}`;
        } else {
            document.getElementById('summaryService').textContent = '-';
            document.getElementById('summaryPrice').textContent = '₹0';
        }

        if (selectedDate) {
            document.getElementById('summaryDate').textContent = formatDate(selectedDate);
        } else {
            document.getElementById('summaryDate').textContent = '-';
        }

        if (selectedSlot) {
            document.getElementById('summaryTime').textContent = `${formatTime(selectedSlot.start)} - ${formatTime(selectedSlot.end)}`;
        } else {
            document.getElementById('summaryTime').textContent = '-';
        }

        // Show summary if anything selected
        summaryDiv.style.display = (selectedService || selectedDate || selectedSlot) ? 'block' : 'none';

        // Enable/disable book button
        bookBtn.disabled = !(selectedService && selectedDate && selectedSlot);
    }

    // Booking form submission
    const bookingForm = document.getElementById('bookingForm');
    const bookingError = document.getElementById('bookingError');
    const bookBtn = document.getElementById('bookBtn');

    bookingForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const customerName = document.getElementById('customerName').value.trim();
        const customerPhone = document.getElementById('customerPhone').value.trim();
        const customerEmail = document.getElementById('customerEmail').value.trim();
        const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

        if (!selectedService || !selectedDate || !selectedSlot) {
            bookingError.textContent = 'Please select a service, date, and time slot.';
            bookingError.style.display = 'block';
            return;
        }

        bookBtn.disabled = true;
        bookBtn.textContent = 'Booking...';
        bookingError.style.display = 'none';

        try {
            const data = await apiRequest('/bookings', {
                method: 'POST',
                body: JSON.stringify({
                    salonId: parseInt(salonId),
                    serviceId: selectedService.id,
                    timeSlotId: selectedSlot.id,
                    customerName,
                    customerPhone,
                    customerEmail,
                    paymentMethod,
                    date: selectedDate
                })
            });

            // Store booking for confirmation page
            localStorage.setItem('lastBooking', JSON.stringify(data.booking));

            // Redirect to confirmation
            window.location.href = `/confirmation.html?id=${data.booking.id}`;

        } catch (error) {
            bookingError.textContent = error.message;
            bookingError.style.display = 'block';
            bookBtn.disabled = false;
            bookBtn.textContent = 'Confirm Booking';
        }
    });
});
