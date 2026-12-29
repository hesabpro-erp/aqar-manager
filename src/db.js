import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
export const DB_PATH = process.env.AQAR_DB || path.join(DB_DIR, 'aqar.db');

fs.mkdirSync(DB_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','agent','client')),
  job_title TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  photo TEXT NOT NULL DEFAULT '',
  agent_id INTEGER,
  client_id INTEGER
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS owners (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT '',
  since TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS agents (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL,
  photo TEXT NOT NULL DEFAULT '',
  target INTEGER NOT NULL DEFAULT 0,
  hired_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS properties (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  kind TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('إيجار','بيع')),
  area INTEGER NOT NULL,
  rooms INTEGER NOT NULL,
  baths INTEGER NOT NULL,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  address TEXT NOT NULL,
  owner_id INTEGER NOT NULL REFERENCES owners(id),
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  rent REAL NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  photo TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  listed_at TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS tenants (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  photo TEXT NOT NULL DEFAULT '',
  job TEXT NOT NULL DEFAULT '',
  since TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'نشط'
);

CREATE TABLE IF NOT EXISTS contracts (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  property_id INTEGER NOT NULL REFERENCES properties(id),
  tenant_id INTEGER NOT NULL REFERENCES tenants(id),
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  start_day TEXT NOT NULL,
  end_day TEXT NOT NULL,
  rent REAL NOT NULL,
  deposit REAL NOT NULL,
  commission REAL NOT NULL,
  status TEXT NOT NULL,
  renew INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  contract_id INTEGER REFERENCES contracts(id),
  property_id INTEGER REFERENCES properties(id),
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  amount REAL NOT NULL,
  due_day TEXT NOT NULL,
  paid_day TEXT,
  method TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  source TEXT NOT NULL,
  interest TEXT NOT NULL,
  budget REAL NOT NULL,
  stage TEXT NOT NULL,
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  created_at TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS appointments (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  lead_id INTEGER REFERENCES leads(id),
  property_id INTEGER NOT NULL REFERENCES properties(id),
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  day TEXT NOT NULL,
  time TEXT NOT NULL,
  kind TEXT NOT NULL,
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS maintenance (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  property_id INTEGER NOT NULL REFERENCES properties(id),
  tenant_id INTEGER REFERENCES tenants(id),
  kind TEXT NOT NULL,
  description TEXT NOT NULL,
  priority TEXT NOT NULL,
  status TEXT NOT NULL,
  cost REAL NOT NULL DEFAULT 0,
  assignee TEXT NOT NULL DEFAULT '',
  opened_at TEXT NOT NULL,
  closed_at TEXT
);
`;

export function one(sql, ...params) {
  return db.prepare(sql).get(...params);
}

export function all(sql, ...params) {
  return db.prepare(sql).all(...params);
}

export function run(sql, ...params) {
  return db.prepare(sql).run(...params);
}

export function isSeeded() {
  try {
    const row = one("SELECT name FROM sqlite_master WHERE type='table' AND name='properties'");
    if (!row) return false;
    return one('SELECT count(*) AS n FROM properties').n > 0;
  } catch {
    return false;
  }
}

export function createSchema() {
  db.exec(SCHEMA);
}

export function getSetting(key, fallback = '') {
  const row = one('SELECT value FROM settings WHERE key = ?', key);
  return row ? row.value : fallback;
}

export function setSetting(key, value) {
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value));
}
