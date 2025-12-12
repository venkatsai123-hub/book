const express = require('express');
const router = express.Router();
const db = require('../database/db');

// POST /api/bookings - Create a new booking
router.post('/', async (req, res) => {
    try {
        const { salonId, serviceId, timeSlotId, customerName, customerPhone, customerEmail, paymentMethod, date } = req.body;

        // Validation
        if (!salonId || !serviceId || !timeSlotId || !customerName || !customerPhone || !date) {
            return res.status(400).json({
                error: 'Missing required fields',
                required: ['salonId', 'serviceId', 'timeSlotId', 'customerName', 'customerPhone', 'date']
            });
        }

        // Validate phone format (Indian mobile number)
        const phoneRegex = /^[6-9]\d{9}$/;
        if (!phoneRegex.test(customerPhone.replace(/\s/g, ''))) {
            return res.status(400).json({ error: 'Invalid phone number. Please enter a valid 10-digit Indian mobile number.' });
        }

        // Validate email if provided
        if (customerEmail) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(customerEmail)) {
                return res.status(400).json({ error: 'Invalid email format' });
            }
        }

        // Validate payment method
        const validPaymentMethods = ['cash', 'upi'];
        const finalPaymentMethod = validPaymentMethods.includes(paymentMethod) ? paymentMethod : 'cash';

        await db.getDb();

        // Check if time slot exists and is available
        const timeSlot = db.get('SELECT * FROM time_slots WHERE id = ? AND is_available = 1', [parseInt(timeSlotId)]);

        if (!timeSlot) {
            return res.status(400).json({ error: 'Selected time slot is not available' });
        }

        // Verify salon and service exist
        const salon = db.get('SELECT * FROM salons WHERE id = ?', [parseInt(salonId)]);
        if (!salon) {
            return res.status(404).json({ error: 'Salon not found' });
        }

        const service = db.get('SELECT * FROM services WHERE id = ? AND salon_id = ?', [parseInt(serviceId), parseInt(salonId)]);
        if (!service) {
            return res.status(404).json({ error: 'Service not found' });
        }

        // Create the booking
        const result = db.run(`
            INSERT INTO bookings (salon_id, service_id, time_slot_id, customer_name, customer_phone, customer_email, date, status, payment_method)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?)
        `, [parseInt(salonId), parseInt(serviceId), parseInt(timeSlotId), customerName, customerPhone, customerEmail || null, date, finalPaymentMethod]);

        const bookingId = result.lastInsertRowid;

        // Mark time slot as unavailable
        db.run('UPDATE time_slots SET is_available = 0 WHERE id = ?', [parseInt(timeSlotId)]);

        // Get the created booking with details
        const booking = db.get(`
            SELECT b.*, 
                   s.name as salon_name, s.address as salon_address, s.city as salon_city, s.upi_id as salon_upi_id,
                   sv.name as service_name, sv.price as service_price, sv.duration_minutes,
                   ts.start_time, ts.end_time
            FROM bookings b
            JOIN salons s ON b.salon_id = s.id
            JOIN services sv ON b.service_id = sv.id
            JOIN time_slots ts ON b.time_slot_id = ts.id
            WHERE b.id = ?
        `, [bookingId]);

        // TODO: Send email confirmation if customerEmail is provided
        // await sendBookingConfirmationEmail(booking);

        res.status(201).json({
            message: 'Booking created successfully',
            booking
        });
    } catch (error) {
        console.error('Booking creation error:', error);
        res.status(500).json({ error: 'Failed to create booking' });
    }
});

// GET /api/bookings/:id - Get booking details
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        await db.getDb();

        const booking = db.get(`
            SELECT b.*, 
                   s.name as salon_name, s.address as salon_address, s.city as salon_city,
                   sv.name as service_name, sv.price as service_price, sv.duration_minutes,
                   ts.start_time, ts.end_time
            FROM bookings b
            JOIN salons s ON b.salon_id = s.id
            JOIN services sv ON b.service_id = sv.id
            JOIN time_slots ts ON b.time_slot_id = ts.id
            WHERE b.id = ?
        `, [parseInt(id)]);

        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        res.json({ booking });
    } catch (error) {
        console.error('Booking fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch booking' });
    }
});

module.exports = router;
