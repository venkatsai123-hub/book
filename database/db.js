const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

let db = null;
let dbInitPromise = null;

const dbPath = path.join(__dirname, 'salon.db');
const schemaPath = path.join(__dirname, 'schema.sql');

async function initDb() {
    if (db) return db;

    const SQL = await initSqlJs();

    // Try to load existing database
    try {
        if (fs.existsSync(dbPath)) {
            const buffer = fs.readFileSync(dbPath);
            db = new SQL.Database(buffer);
            console.log('📂 Database loaded from file');
        } else {
            db = new SQL.Database();
            console.log('📂 New database created');
        }
    } catch (e) {
        console.error('Database load error:', e);
        db = new SQL.Database();
    }

    // Run schema
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    db.run(schema);

    return db;
}

// Start initialization immediately
dbInitPromise = initDb();

// Save database to file
function saveDb() {
    if (db) {
        try {
            const data = db.export();
            const buffer = Buffer.from(data);
            fs.writeFileSync(dbPath, buffer);
        } catch (e) {
            console.error('Database save error:', e);
        }
    }
}

// Ensure db is ready before using
async function getDb() {
    if (!db) {
        await dbInitPromise;
    }
    return db;
}

// Helper to run a query and get all results
function all(sql, params = []) {
    if (!db) {
        throw new Error('Database not initialized');
    }
    const stmt = db.prepare(sql);
    if (params.length > 0) {
        stmt.bind(params);
    }
    const results = [];
    while (stmt.step()) {
        results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
}

// Helper to run a query and get first result
function get(sql, params = []) {
    const results = all(sql, params);
    return results[0] || null;
}

// Helper to run a query without results (INSERT, UPDATE, DELETE)
function run(sql, params = []) {
    if (!db) {
        throw new Error('Database not initialized');
    }
    db.run(sql, params);

    // Get last insert row id using a separate statement
    const result = db.exec("SELECT last_insert_rowid() as id");
    const lastId = result.length > 0 && result[0].values.length > 0 ? result[0].values[0][0] : 0;
    const changes = db.getRowsModified();

    saveDb();

    return {
        lastInsertRowid: lastId,
        changes: changes
    };
}

module.exports = {
    getDb,
    dbInitPromise,
    all,
    get,
    run,
    saveDb
};
