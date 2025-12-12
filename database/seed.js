const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

const dbPath = path.join(__dirname, 'salon.db');
const schemaPath = path.join(__dirname, 'schema.sql');

async function seed() {
    console.log('🌱 Seeding database...');

    const SQL = await initSqlJs();
    const db = new SQL.Database();

    // Run schema
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    db.run(schema);

    // Hash password
    const hashPassword = (password) => bcrypt.hashSync(password, 10);

    // Insert admin user
    db.run(
        "INSERT INTO users (name, email, phone, role, password_hash) VALUES (?, ?, ?, ?, ?)",
        ['Admin User', 'admin@bookyourstyle.com', '9999999999', 'admin', hashPassword('admin123')]
    );
    const adminId = db.exec("SELECT last_insert_rowid()")[0].values[0][0];

    // Insert salon owners
    const owners = [
        { name: 'Rajesh Kumar', email: 'owner1@salon.com', phone: '9876543210' },
        { name: 'Priya Sharma', email: 'owner2@salon.com', phone: '9876543211' },
        { name: 'Amit Patel', email: 'owner3@salon.com', phone: '9876543212' },
        { name: 'Sunita Verma', email: 'owner4@salon.com', phone: '9876543213' },
        { name: 'Vikram Singh', email: 'owner5@salon.com', phone: '9876543214' }
    ];

    const ownerIds = [];
    for (const owner of owners) {
        db.run(
            "INSERT INTO users (name, email, phone, role, password_hash) VALUES (?, ?, ?, ?, ?)",
            [owner.name, owner.email, owner.phone, 'salon_owner', hashPassword('password123')]
        );
        ownerIds.push(db.exec("SELECT last_insert_rowid()")[0].values[0][0]);
    }

    console.log('✅ Users created');

    // Insert salons
    const salons = [
        {
            name: 'Style Studio',
            city: 'Indore',
            locality: 'Vijay Nagar',
            address: '123, Vijay Nagar Main Road, Indore - 452010',
            description: 'Premium unisex salon offering latest haircuts, styling, and grooming services. Expert stylists with 10+ years experience.',
            avg_price_level: 'moderate',
            rating: 4.5,
            owner_id: ownerIds[0],
            opening_hours: '10:00 AM - 8:00 PM',
            image_url: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800'
        },
        {
            name: 'Glamour Touch',
            city: 'Jaipur',
            locality: 'Malviya Nagar',
            address: '45, Malviya Nagar, Near Central Mall, Jaipur - 302017',
            description: 'Luxury salon and spa specializing in bridal makeup, hair treatments, and skincare. AC facility with premium ambiance.',
            avg_price_level: 'premium',
            rating: 4.8,
            owner_id: ownerIds[1],
            opening_hours: '9:00 AM - 9:00 PM',
            image_url: 'https://images.unsplash.com/photo-1633681926022-84c23e8cb2d6?w=800'
        },
        {
            name: 'Quick Cuts',
            city: 'Lucknow',
            locality: 'Gomti Nagar',
            address: '78, Gomti Nagar Extension, Lucknow - 226010',
            description: 'Fast and affordable haircuts for men and kids. Walk-ins welcome. Clean and hygienic environment.',
            avg_price_level: 'budget',
            rating: 4.2,
            owner_id: ownerIds[2],
            opening_hours: '9:00 AM - 7:00 PM',
            image_url: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?w=800'
        },
        {
            name: 'Urban Styles',
            city: 'Bhopal',
            locality: 'MP Nagar',
            address: '22, Zone-II, MP Nagar, Bhopal - 462011',
            description: 'Trendy salon for young professionals. Specializing in modern hairstyles, beard grooming, and express facials.',
            avg_price_level: 'moderate',
            rating: 4.4,
            owner_id: ownerIds[3],
            opening_hours: '10:00 AM - 8:00 PM',
            image_url: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=800'
        },
        {
            name: 'Classic Barbers',
            city: 'Nagpur',
            locality: 'Dharampeth',
            address: '56, Dharampeth, Near Law College, Nagpur - 440010',
            description: 'Traditional barbershop with modern touch. Best hot towel shaves and classic haircuts in the city.',
            avg_price_level: 'budget',
            rating: 4.6,
            owner_id: ownerIds[4],
            opening_hours: '8:00 AM - 8:00 PM',
            image_url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800'
        }
    ];

    const salonIds = [];
    for (const salon of salons) {
        db.run(
            `INSERT INTO salons (name, city, locality, address, description, avg_price_level, rating, owner_id, opening_hours, image_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [salon.name, salon.city, salon.locality, salon.address, salon.description,
            salon.avg_price_level, salon.rating, salon.owner_id, salon.opening_hours, salon.image_url]
        );
        salonIds.push(db.exec("SELECT last_insert_rowid()")[0].values[0][0]);
    }

    console.log('✅ Salons created');

    // Service templates
    const serviceTemplates = [
        { name: "Men's Haircut", description: 'Professional haircut with styling', duration: 30, priceRange: [150, 400], category: 'haircut' },
        { name: "Women's Haircut", description: 'Haircut with wash and blow dry', duration: 45, priceRange: [300, 800], category: 'haircut' },
        { name: 'Kids Haircut', description: 'Gentle haircut for children', duration: 20, priceRange: [100, 250], category: 'haircut' },
        { name: 'Beard Trim', description: 'Beard shaping and trimming', duration: 15, priceRange: [80, 200], category: 'grooming' },
        { name: 'Clean Shave', description: 'Hot towel shave with aftershave', duration: 20, priceRange: [100, 300], category: 'grooming' },
        { name: 'Hair Color', description: 'Full hair coloring service', duration: 60, priceRange: [500, 1500], category: 'grooming' },
        { name: 'Basic Facial', description: 'Deep cleansing facial treatment', duration: 45, priceRange: [300, 800], category: 'facial' },
        { name: 'Premium Facial', description: 'Advanced facial with massage', duration: 60, priceRange: [800, 2000], category: 'facial' },
        { name: 'Express Facial', description: 'Quick refreshing facial', duration: 20, priceRange: [200, 500], category: 'facial' },
        { name: 'Head Massage', description: 'Relaxing scalp massage', duration: 30, priceRange: [200, 500], category: 'spa' },
        { name: 'Hair Spa', description: 'Deep conditioning hair treatment', duration: 45, priceRange: [400, 1000], category: 'spa' }
    ];

    const salonServiceMap = {
        0: [0, 1, 2, 3, 5, 6, 9, 10],
        1: [1, 2, 5, 6, 7, 9, 10],
        2: [0, 2, 3, 4],
        3: [0, 1, 3, 5, 6, 8, 9],
        4: [0, 2, 3, 4, 9]
    };

    const getPriceByLevel = (priceRange, level) => {
        const [min, max] = priceRange;
        switch (level) {
            case 'budget': return Math.round(min + (max - min) * 0.2);
            case 'moderate': return Math.round(min + (max - min) * 0.5);
            case 'premium': return Math.round(min + (max - min) * 0.9);
            default: return Math.round((min + max) / 2);
        }
    };

    salonIds.forEach((salonId, salonIndex) => {
        const salon = salons[salonIndex];
        const serviceIndices = salonServiceMap[salonIndex] || [0, 1, 2, 3];

        serviceIndices.forEach(serviceIndex => {
            const template = serviceTemplates[serviceIndex];
            const price = getPriceByLevel(template.priceRange, salon.avg_price_level);
            db.run(
                `INSERT INTO services (salon_id, name, description, duration_minutes, price, category)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [salonId, template.name, template.description, template.duration, price, template.category]
            );
        });
    });

    console.log('✅ Services created');

    // Generate time slots for next 7 days
    const slots = [
        { start: '09:00', end: '09:30' },
        { start: '09:30', end: '10:00' },
        { start: '10:00', end: '10:30' },
        { start: '10:30', end: '11:00' },
        { start: '11:00', end: '11:30' },
        { start: '11:30', end: '12:00' },
        { start: '12:00', end: '12:30' },
        { start: '12:30', end: '13:00' },
        { start: '14:00', end: '14:30' },
        { start: '14:30', end: '15:00' },
        { start: '15:00', end: '15:30' },
        { start: '15:30', end: '16:00' },
        { start: '16:00', end: '16:30' },
        { start: '16:30', end: '17:00' },
        { start: '17:00', end: '17:30' },
        { start: '17:30', end: '18:00' },
        { start: '18:00', end: '18:30' },
        { start: '18:30', end: '19:00' },
        { start: '19:00', end: '19:30' },
        { start: '19:30', end: '20:00' }
    ];

    const today = new Date();
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
        const date = new Date(today);
        date.setDate(date.getDate() + dayOffset);
        const dateStr = date.toISOString().split('T')[0];

        salonIds.forEach(salonId => {
            slots.forEach(slot => {
                db.run(
                    `INSERT INTO time_slots (salon_id, date, start_time, end_time, is_available)
                     VALUES (?, ?, ?, ?, ?)`,
                    [salonId, dateStr, slot.start, slot.end, 1]
                );
            });
        });
    }

    console.log('✅ Time slots created');

    // Save database
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);

    console.log('🎉 Database seeding complete!');
    console.log('\n📋 Test credentials:');
    console.log('   Admin: admin@bookyourstyle.com / admin123');
    console.log('   Owner: owner1@salon.com / password123');

    db.close();
}

seed().catch(console.error);
