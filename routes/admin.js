const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { authenticate, requireRole } = require('../middleware/auth');

// All routes require admin authentication
router.use(authenticate);
router.use(requireRole('admin'));

// GET /api/admin/overview - Get admin dashboard stats
router.get('/overview', async (req, res) => {
    try {
        await db.getDb();

        // Get counts
        const salonCount = db.get('SELECT COUNT(*) as count FROM salons');
        const bookingCount = db.get('SELECT COUNT(*) as count FROM bookings');
        const userCount = db.get('SELECT COUNT(*) as count FROM users');

        // Get today's bookings
        const today = new Date().toISOString().split('T')[0];
        const todayBookings = db.get('SELECT COUNT(*) as count FROM bookings WHERE date = ?', [today]);

        // Get booking stats by status
        const bookingStats = db.get(`
            SELECT 
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmed,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
            FROM bookings
        `);

        // Get recent bookings
        const recentBookings = db.all(`
            SELECT b.*, 
                   s.name as salon_name, s.city as salon_city,
                   sv.name as service_name, sv.price as service_price,
                   ts.start_time, ts.end_time
            FROM bookings b
            JOIN salons s ON b.salon_id = s.id
            JOIN services sv ON b.service_id = sv.id
            JOIN time_slots ts ON b.time_slot_id = ts.id
            ORDER BY b.created_at DESC
            LIMIT 20
        `);

        // Get all salons
        const salons = db.all(`
            SELECT s.*, u.name as owner_name, u.email as owner_email,
                   (SELECT COUNT(*) FROM bookings WHERE salon_id = s.id) as booking_count
            FROM salons s
            LEFT JOIN users u ON s.owner_id = u.id
            ORDER BY s.name
        `);

        res.json({
            stats: {
                totalSalons: salonCount ? salonCount.count : 0,
                totalBookings: bookingCount ? bookingCount.count : 0,
                totalUsers: userCount ? userCount.count : 0,
                todayBookings: todayBookings ? todayBookings.count : 0,
                bookingsByStatus: bookingStats || { pending: 0, confirmed: 0, completed: 0, cancelled: 0 }
            },
            recentBookings,
            salons
        });
    } catch (error) {
        console.error('Admin overview error:', error);
        res.status(500).json({ error: 'Failed to fetch admin overview' });
    }
});

module.exports = router;
