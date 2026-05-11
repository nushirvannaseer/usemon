import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'

const dbPath = join(app.getPath('userData'), 'usemon.db')
const db = new Database(dbPath)

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS power_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    wattage REAL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
`)

export function logPower(wattage: number): void {
  const stmt = db.prepare('INSERT INTO power_logs (wattage) VALUES (?)')
  stmt.run(wattage)
}

export function getPowerHistory(limit = 100): any[] {
  const stmt = db.prepare('SELECT * FROM power_logs ORDER BY timestamp DESC LIMIT ?')
  return stmt.all(limit).reverse()
}

export function getWeeklyUsage(): { totalKwh: number; avgWatts: number } {
  const stmt = db.prepare(`
    SELECT 
      SUM(wattage) / 360 / 1000 as totalKwh,
      AVG(wattage) as avgWatts
    FROM power_logs 
    WHERE timestamp >= datetime('now', '-7 days')
  `)
  const result = stmt.get() as { totalKwh: number; avgWatts: number }
  return {
    totalKwh: result.totalKwh || 0,
    avgWatts: result.avgWatts || 0
  }
}

export function getMonthlyUsage(): { totalKwh: number; avgWatts: number } {
  const stmt = db.prepare(`
    SELECT 
      SUM(wattage) / 360 / 1000 as totalKwh,
      AVG(wattage) as avgWatts
    FROM power_logs 
    WHERE timestamp >= datetime('now', 'start of month')
  `)
  const result = stmt.get() as { totalKwh: number; avgWatts: number }
  return {
    totalKwh: result.totalKwh || 0,
    avgWatts: result.avgWatts || 0
  }
}

export function setSetting(key: string, value: string): void {
  const stmt = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
  stmt.run(key, value)
}

export function getSetting(key: string): string | null {
  const stmt = db.prepare('SELECT value FROM settings WHERE key = ?')
  const result = stmt.get(key) as { value: string } | undefined
  return result ? result.value : null
}

export default db
