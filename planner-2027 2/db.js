const Database = require('better-sqlite3'), fs = require('fs'), path = require('path');
const { RESOURCES } = require('./modules');
const file = path.resolve(process.env.DB_PATH || 'data/planner.db');
fs.mkdirSync(path.dirname(file), { recursive: true });
const db = new Database(file);
db.pragma('journal_mode=WAL'); db.pragma('foreign_keys=ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS profiles(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,name TEXT,bio TEXT,birthday TEXT);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS reset_tokens(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS uploaded_images(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,path TEXT NOT NULL,mime TEXT,original_name TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_img_user ON uploaded_images(user_id);`);
if (!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === 'is_demo')) db.exec('ALTER TABLE users ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0');
const ct = { text: 'TEXT', textarea: 'TEXT', url: 'TEXT', date: 'TEXT', time: 'TEXT', select: 'TEXT', number: 'REAL', bool: 'INTEGER NOT NULL DEFAULT 0', ref: 'INTEGER', image: 'INTEGER' };
for (const r of RESOURCES) {
  const cols = r.fields.map(f => {
    let s = `${f.n} ${ct[f.t]}`;
    if (f.req && f.t !== 'bool') s += ' NOT NULL';
    if (f.t === 'ref') s += ` REFERENCES ${f.ref}(id) ON DELETE ${f.req ? 'CASCADE' : 'SET NULL'}`;
    if (f.t === 'image') s += ' REFERENCES uploaded_images(id) ON DELETE SET NULL';
    return s
  }).join(',');
  db.exec(`CREATE TABLE IF NOT EXISTS ${r.id}(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,${cols},created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP${r.unique ? `,UNIQUE(${r.unique})` : ''});
  CREATE INDEX IF NOT EXISTS idx_${r.id}_user ON ${r.id}(user_id);`);
}
module.exports = db;
