import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password_hash TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orgs (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, plan TEXT NOT NULL DEFAULT 'starter', trial_until TEXT, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS memberships (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  role TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (user_id, org_id));
CREATE TABLE IF NOT EXISTS invites (
  token TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  email TEXT NOT NULL, role TEXT NOT NULL, invited_by TEXT, expires_at TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS campaigns (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, org_id TEXT NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  id TEXT NOT NULL, platform TEXT NOT NULL, data TEXT NOT NULL, UNIQUE (org_id, id));
CREATE TABLE IF NOT EXISTS connections (
  org_id TEXT NOT NULL REFERENCES orgs(id) ON DELETE CASCADE,
  platform TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (org_id, platform));
`;

const g = globalThis as unknown as { __adhubDbs?: Map<string, Database.Database> };

/** Eine Datenbankverbindung pro Datei (SQLite ist schnell genug und schreibt Änderungen nacheinander). */
export function db(): Database.Database {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
  const file = path.join(dir, "adhub.db");
  const pool = (g.__adhubDbs ??= new Map());
  let d = pool.get(file);
  if (!d) {
    fs.mkdirSync(dir, { recursive: true });
    d = new Database(file);
    d.pragma("journal_mode = WAL");
    d.pragma("foreign_keys = ON");
    d.exec(SCHEMA);
    pool.set(file, d);
  }
  return d;
}
