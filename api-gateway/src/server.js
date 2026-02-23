import cors from "cors";
import express from "express";
import mqtt from "mqtt";
import "dotenv/config";
import { initDb } from "./db/client.js";

const port = Number(process.env.PORT || 3000);
const mqttUrl = process.env.MQTT_URL || "mqtt://localhost:1883";
const mqttTopic = process.env.MQTT_TOPIC || "iot/devices/+/telemetry";
const apiKey = process.env.API_KEY || "change-this-api-key";
const dbPath = process.env.DB_PATH || "./data/app.db";

const db = initDb(dbPath, "./src/db/init.sql");
const app = express();

app.use(cors());
app.use(express.json());

function requireApiKey(req, res, next) {
  const key = req.header("x-api-key");
  if (!key || key !== apiKey) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

function parseTelemetry(payload) {
  const deviceId = String(payload.deviceId || "").trim();
  const ts = String(payload.ts || "").trim();
  const tempC = Number(payload.tempC);
  const humidity = Number(payload.humidity);
  const pulse = Number(payload.pulse);

  if (!deviceId || !ts || Number.isNaN(tempC) || Number.isNaN(humidity) || Number.isNaN(pulse)) {
    return null;
  }

  return {
    device_id: deviceId,
    ts,
    temp_c: tempC,
    humidity,
    pulse: Math.round(pulse),
  };
}

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "api-gateway" });
});

app.get("/readings/latest", requireApiKey, (req, res) => {
  const deviceId = String(req.query.deviceId || "").trim();
  if (!deviceId) {
    return res.status(400).json({ error: "deviceId is required" });
  }

  const row = db.getLatest(deviceId);
  if (!row) {
    return res.status(404).json({ error: "No readings found" });
  }

  res.json(row);
});

app.get("/readings/history", requireApiKey, (req, res) => {
  const deviceId = String(req.query.deviceId || "").trim();
  const limit = Math.min(Number(req.query.limit || 50), 500);

  if (!deviceId) {
    return res.status(400).json({ error: "deviceId is required" });
  }

  const rows = db.getHistory(deviceId, Number.isNaN(limit) ? 50 : limit);
  res.json(rows);
});

const mqttClient = mqtt.connect(mqttUrl);

mqttClient.on("connect", () => {
  console.log(`[api] Connected to MQTT broker: ${mqttUrl}`);
  mqttClient.subscribe(mqttTopic, (err) => {
    if (err) {
      console.error(`[api] Subscribe failed for ${mqttTopic}:`, err.message);
      return;
    }
    console.log(`[api] Subscribed to topic: ${mqttTopic}`);
  });
});

mqttClient.on("message", (topic, messageBuffer) => {
  try {
    const raw = JSON.parse(messageBuffer.toString("utf8"));
    const reading = parseTelemetry(raw);

    if (!reading) {
      console.warn(`[api] Invalid payload on ${topic}`);
      return;
    }

    db.insertReading(reading);
    console.log(`[api] Stored reading for device ${reading.device_id}`);
  } catch (err) {
    console.error(`[api] Failed to process MQTT message on ${topic}:`, err.message);
  }
});

mqttClient.on("error", (err) => {
  console.error("[api] MQTT error:", err.message);
});

const server = app.listen(port, () => {
  console.log(`[api] Listening on http://localhost:${port}`);
});

function shutdown() {
  console.log("[api] Shutting down...");
  try {
    mqttClient.end(true);
    db.close();
    server.close(() => process.exit(0));
  } catch (_err) {
    process.exit(1);
  }
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);