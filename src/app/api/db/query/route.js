import { NextResponse } from 'next/server';
import sqlite3 from 'sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.resolve(process.cwd(), '.helper_data', 'localize.db');

// Ensure DB directory exists and initialize DB schema
function initDb() {
  const dbDir = path.dirname(dbPath);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  const db = new sqlite3.Database(dbPath);
  db.serialize(() => {
    db.run(`
      CREATE TABLE IF NOT EXISTS started_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE,
        description TEXT,
        date_started TEXT,
        date_last_active TEXT,
        status TEXT DEFAULT 'active'
      )
    `);

    db.run(`
      CREATE TABLE IF NOT EXISTS project_backlog (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE,
        description TEXT,
        date_added TEXT,
        notes TEXT
      )
    `);
    
    // Seed initial started projects if empty (INSERT OR IGNORE handles deduplication via the UNIQUE constraint on name)
    db.run("INSERT OR IGNORE INTO started_items (name, description, date_started, date_last_active, status) VALUES (?, ?, ?, ?, ?)",
      ["project localize", "Set up local ML models and SQL database tracker in Weekly Review Helper", "2026-06-15", "2026-06-20", "active"]);
    db.run("INSERT OR IGNORE INTO started_items (name, description, date_started, date_last_active, status) VALUES (?, ?, ?, ?, ?)",
      ["100 Days of Code", "Daily programming practice grind", "2026-06-19", "2026-06-20", "active"]);

    // Seed initial project ideas if empty
    db.run("INSERT OR IGNORE INTO project_backlog (name, description, date_added, notes) VALUES (?, ?, ?, ?)",
      ["App Development Solutions", "Build Next.js based custom automation panels", "2026-06-20", "A project idea to make app-based solutions easier"]);
    db.run("INSERT OR IGNORE INTO project_backlog (name, description, date_added, notes) VALUES (?, ?, ?, ?)",
      ["Boxing Basics Training", "Learn basic punch combinations and boxing footwork", "2026-06-10", "Goal: practice punches at park or gym"]);
  });
  db.close();
}

// Execute database SQL command
function executeSql(sql, params = []) {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) return reject(err);
    });

    const isSelect = sql.trim().toLowerCase().startsWith('select') || sql.trim().toLowerCase().startsWith('pragma');

    if (isSelect) {
      db.all(sql, params, (err, rows) => {
        db.close();
        if (err) return reject(err);
        resolve({ rows, type: 'select' });
      });
    } else {
      db.run(sql, params, function(err) {
        db.close();
        if (err) return reject(err);
        resolve({
          type: 'run',
          lastID: this.lastID,
          changes: this.changes
        });
      });
    }
  });
}

export async function POST(request) {
  try {
    initDb(); // Ensure tables are set up
    const { query, params } = await request.json();
    if (!query) {
      return NextResponse.json({ error: 'SQL query string is required' }, { status: 400 });
    }

    const result = await executeSql(query, params || []);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET lists all tables schema metadata for interactive SQL guides
export async function GET(request) {
  try {
    initDb();
    const started = await executeSql("SELECT * FROM started_items ORDER BY date_last_active DESC;");
    const backlog = await executeSql("SELECT * FROM project_backlog ORDER BY date_added DESC;");
    return NextResponse.json({
      success: true,
      startedItems: started.rows,
      projectBacklog: backlog.rows
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
