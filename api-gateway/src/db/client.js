import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export function initDb(dbPath, initSqlPath) {
  const resolvedDbPath = path.resolve(process.cwd(), dbPath);
  const dbDir = path.dirname(resolvedDbPath);
  fs.mkdirSync(dbDir, { recursive: true });

  const db = new Database(resolvedDbPath);

  const initSql = fs.readFileSync(path.resolve(process.cwd(), initSqlPath), "utf8");
  db.exec(initSql);

  const insertStmt = db.prepare(`
    INSERT INTO readings (device_id, ts, temp_c, humidity, pulse)
    VALUES (@device_id, @ts, @temp_c, @humidity, @pulse)
  `);

  const latestByDeviceStmt = db.prepare(`
    SELECT id, device_id AS deviceId, ts, temp_c AS tempC, humidity, pulse
    FROM readings
    WHERE device_id = ?
    ORDER BY ts DESC
    LIMIT 1
  `);

  const historyByDeviceStmt = db.prepare(`
    SELECT id, device_id AS deviceId, ts, temp_c AS tempC, humidity, pulse
    FROM readings
    WHERE device_id = ?
    ORDER BY ts DESC
    LIMIT ?
  `);

  return {
    insertReading(reading) {
      insertStmt.run(reading);
    },
    getLatest(deviceId) {
      return latestByDeviceStmt.get(deviceId);
    },
    getHistory(deviceId, limit) {
      return historyByDeviceStmt.all(deviceId, limit);
    },
    close() {
      db.close();
    },
  };
}