import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = process.env.DB_PATH ?? path.join(process.cwd(), "data", "analytics.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
  }
  return _db;
}

export function initDb(): void {
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id     TEXT    NOT NULL,
      session_id  TEXT    NOT NULL,
      event       TEXT    NOT NULL,
      url         TEXT,
      referrer    TEXT,
      props       TEXT,
      ts          INTEGER NOT NULL,
      created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_events_site   ON events(site_id);
    CREATE INDEX IF NOT EXISTS idx_events_event  ON events(event);
    CREATE INDEX IF NOT EXISTS idx_events_ts     ON events(ts);
  `);
  console.log("[analytics-db] initialized at", DB_PATH);
}
