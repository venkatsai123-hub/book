const express = require('express');
const router = express.Router();
const db = require('../database/db');

// GET /api/salons - List salons with optional filters
router.get('/', async (req, res) => {
    try {
        const { city, locality, category, service, search } = req.query;

        await db.getDb();

        let query = `
            SELECT s.*, 
                   (SELECT GROUP_CONCAT(DISTINCT category) FROM services WHERE salon_id = s.id) as categories,
                   (SELECT COUNT(*) FROM services WHERE salon_id = s.id) as service_count
            FROM salons s
            WHERE 1=1
        `;
        const params = [];

        if (city && city !== 'all') {
            query += ' AND LOWER(s.city) = LOWER(?)';
            params.push(city);
        }

        if (locality && locality !== 'all') {
            query += ' AND LOWER(s.locality) = LOWER(?)';
            params.push(locality);
        }

        if (category && category !== 'all') {
            query += ' AND s.id IN (SELECT salon_id FROM services WHERE LOWER(category) = LOWER(?))';
            params.push(category);
        }

        // Service-first search - filter by specific service name
        if (service && service !== 'all') {
            query += ' AND s.id IN (SELECT salon_id FROM services WHERE LOWER(name) LIKE LOWER(?))';
            params.push(`%${service}%`);
        }

        if (search) {
            query += ' AND (LOWER(s.name) LIKE LOWER(?) OR LOWER(s.city) LIKE LOWER(?) OR LOWER(s.locality) LIKE LOWER(?))';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        query += ' ORDER BY s.rating DESC';

        const salons = db.all(query, params);

        // Get unique cities for filter
        const cities = db.all('SELECT DISTINCT city FROM salons ORDER BY city');

        // Get unique localities for filter (optionally filtered by city)
        let localityQuery = 'SELECT DISTINCT locality FROM salons';
        const localityParams = [];
        if (city && city !== 'all') {
            localityQuery += ' WHERE LOWER(city) = LOWER(?)';
            localityParams.push(city);
        }
        localityQuery += ' ORDER BY locality';
        const localities = db.all(localityQuery, localityParams);

        // Get unique categories for filter
        const categories = db.all('SELECT DISTINCT category FROM services WHERE category IS NOT NULL ORDER BY category');

        res.json({
            salons,
            filters: {
                cities: cities.map(c => c.city),
                localities: localities.map(l => l.locality),
                categories: categories.map(c => c.category)
            }
        });
    } catch (error) {
        console.error('Salons list error:', error);
        res.status(500).json({ error: 'Failed to fetch salons' });
    }
});

// GET /api/salons/services/all - Get all unique services (for service-first search)
router.get('/services/all', async (req, res) => {
    try {
        await db.getDb();

        // Get all unique services grouped by category with price ranges
        const services = db.all(`
            SELECT 
                name,
                category,
                MIN(price) as min_price,
                MAX(price) as max_price,
                AVG(price) as avg_price,
                COUNT(DISTINCT salon_id) as salon_count,
                MIN(duration_minutes) as min_duration,
                MAX(duration_minutes) as max_duration
            FROM services 
            WHERE name IS NOT NULL
            GROUP BY LOWER(name), category
            ORDER BY category, name
        `);

        // Get categories with service counts
        const categories = db.all(`
            SELECT 
                category,
                COUNT(DISTINCT name) as service_count,
                COUNT(DISTINCT salon_id) as salon_count
            FROM services
            WHERE category IS NOT NULL
            GROUP BY category
            ORDER BY category
        `);

        res.json({
            services,
            categories
        });
    } catch (error) {
        console.error('Services list error:', error);
        res.status(500).json({ error: 'Failed to fetch services' });
    }
});

// GET /api/salons/:id - Get salon details with services and available slots
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { date } = req.query;

        await db.getDb();

        const salon = db.get('SELECT * FROM salons WHERE id = ?', [parseInt(id)]);

        if (!salon) {
            return res.status(404).json({ error: 'Salon not found' });
        }

        // Get services
        const services = db.all('SELECT * FROM services WHERE salon_id = ? ORDER BY category, price', [parseInt(id)]);

        // Get available time slots for the specified date (or today)
        const slotDate = date || new Date().toISOString().split('T')[0];
        const timeSlots = db.all(`
            SELECT * FROM time_slots 
            WHERE salon_id = ? AND date = ? AND is_available = 1
            ORDER BY start_time
        `, [parseInt(id), slotDate]);

        // Get available dates (next 7 days with at least one slot)
        const today = new Date();
        const availableDates = [];
        for (let i = 0; i < 7; i++) {
            const checkDate = new Date(today);
            checkDate.setDate(today.getDate() + i);
            const dateStr = checkDate.toISOString().split('T')[0];

            const slotCount = db.get(`
                SELECT COUNT(*) as count FROM time_slots 
                WHERE salon_id = ? AND date = ? AND is_available = 1
            `, [parseInt(id), dateStr]);

            if (slotCount && slotCount.count > 0) {
                availableDates.push({
                    date: dateStr,
                    slots: slotCount.count
                });
            }
        }

        res.json({
            salon,
            services,
            timeSlots,
            availableDates,
            selectedDate: slotDate
        });
    } catch (error) {
        console.error('Salon details error:', error);
        res.status(500).json({ error: 'Failed to fetch salon details' });
    }
});

module.exports = router;
