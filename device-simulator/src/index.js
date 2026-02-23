import mqtt from "mqtt";
import "dotenv/config";

const mqttUrl = process.env.MQTT_URL || "mqtt://localhost:1883";
const deviceId = process.env.DEVICE_ID || "dev-001";
const intervalMs = Number(process.env.PUBLISH_INTERVAL_MS || 2000);
const topic = `iot/devices/${deviceId}/telemetry`;

const client = mqtt.connect(mqttUrl);

function createPayload() {
  const now = new Date();
  const tempC = Number((22 + Math.random() * 8).toFixed(2));
  const humidity = Number((40 + Math.random() * 30).toFixed(2));
  const pulse = Math.floor(60 + Math.random() * 30);

  return {
    deviceId,
    ts: now.toISOString(),
    tempC,
    humidity,
    pulse,
  };
}

client.on("connect", () => {
  console.log(`[simulator] Connected to ${mqttUrl}`);
  console.log(`[simulator] Publishing to topic: ${topic}`);

  setInterval(() => {
    const payload = createPayload();
    client.publish(topic, JSON.stringify(payload), { qos: 0 }, (err) => {
      if (err) {
        console.error("[simulator] Publish failed:", err.message);
        return;
      }
      console.log("[simulator] Sent:", payload);
    });
  }, intervalMs);
});

client.on("error", (err) => {
  console.error("[simulator] MQTT error:", err.message);
});