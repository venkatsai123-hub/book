const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticate, requireRole } = require('../middleware/auth');

// All routes require salon_owner authentication
router.use(authenticate);
router.use(requireRole('salon_owner'));

// GET /api/owner/bookings - Get bookings for the owner's salon
router.get('/bookings', async (req, res) => {
    try {
        const { salonId } = req.user;
        const { status, date } = req.query;

        if (!salonId) {
            return res.status(400).json({ error: 'No salon associated with this account' });
        }

        await db.getDb();

        let query = `
            SELECT b.*, 
                   sv.name as service_name, sv.price as service_price, sv.duration_minutes,
                   ts.start_time, ts.end_time
            FROM bookings b
            JOIN services sv ON b.service_id = sv.id
            JOIN time_slots ts ON b.time_slot_id = ts.id
            WHERE b.salon_id = ?
        `;
        const params = [salonId];

        if (status && status !== 'all') {
            query += ' AND b.status = ?';
            params.push(status);
        }

        if (date) {
            query += ' AND b.date = ?';
            params.push(date);
        }

        query += ' ORDER BY b.date DESC, ts.start_time ASC';

        const bookings = db.all(query, params);

        // Get today's bookings count
        const today = new Date().toISOString().split('T')[0];
        const todayCount = db.get(`
            SELECT COUNT(*) as count FROM bookings 
            WHERE salon_id = ? AND date = ?
        `, [salonId, today]);

        // Get stats
        const stats = db.get(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
            FROM bookings WHERE salon_id = ?
        `, [salonId]);

        res.json({
            bookings,
            todayCount: todayCount ? todayCount.count : 0,
            stats: stats || { total: 0, pending: 0, confirmed: 0, completed: 0, cancelled: 0 }
        });
    } catch (error) {
        console.error('Owner bookings error:', error);
        res.status(500).json({ error: 'Failed to fetch bookings' });
    }
});

// PATCH /api/owner/bookings/:id - Update booking status
router.patch('/bookings/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const { salonId } = req.user;

        const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                error: 'Invalid status',
                validStatuses
            });
        }

        await db.getDb();

        // Verify booking belongs to user's salon
        const booking = db.get('SELECT * FROM bookings WHERE id = ? AND salon_id = ?', [parseInt(id), salonId]);

        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }

        // Update status
        db.run('UPDATE bookings SET status = ? WHERE id = ?', [status, parseInt(id)]);

        // If cancelled, make the time slot available again
        if (status === 'cancelled') {
            db.run('UPDATE time_slots SET is_available = 1 WHERE id = ?', [booking.time_slot_id]);
        }

        const updatedBooking = db.get(`
            SELECT b.*, 
                   sv.name as service_name, sv.price as service_price,
                   ts.start_time, ts.end_time
            FROM bookings b
            JOIN services sv ON b.service_id = sv.id
            JOIN time_slots ts ON b.time_slot_id = ts.id
            WHERE b.id = ?
        `, [parseInt(id)]);

        res.json({
            message: 'Booking status updated',
            booking: updatedBooking
        });
    } catch (error) {
        console.error('Update booking error:', error);
        res.status(500).json({ error: 'Failed to update booking' });
    }
});

// PATCH /api/owner/slots/:id - Mark time slot as unavailable
router.patch('/slots/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { isAvailable } = req.body;
        const { salonId } = req.user;

        await db.getDb();

        // Verify slot belongs to user's salon
        const slot = db.get('SELECT * FROM time_slots WHERE id = ? AND salon_id = ?', [parseInt(id), salonId]);

        if (!slot) {
            return res.status(404).json({ error: 'Time slot not found' });
        }

        db.run('UPDATE time_slots SET is_available = ? WHERE id = ?', [isAvailable ? 1 : 0, parseInt(id)]);

        res.json({ message: 'Time slot updated' });
    } catch (error) {
        console.error('Update slot error:', error);
        res.status(500).json({ error: 'Failed to update time slot' });
    }
});

// GET /api/owner/salon - Get owner's salon info
router.get('/salon', async (req, res) => {
    try {
        const { salonId } = req.user;

        if (!salonId) {
            return res.status(400).json({ error: 'No salon associated with this account' });
        }

        await db.getDb();

        const salon = db.get('SELECT * FROM salons WHERE id = ?', [salonId]);

        res.json({ salon });
    } catch (error) {
        console.error('Owner salon error:', error);
        res.status(500).json({ error: 'Failed to fetch salon info' });
    }
});

module.exports = router;
