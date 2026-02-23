# IoT Telemetry Hub

A practical end-to-end IoT architecture sample using:
- Device Simulator (Node.js + MQTT)
- MQTT Broker (Eclipse Mosquitto via Docker)
- API Gateway (Node.js + Express + MQTT subscriber)
- Database (SQLite)
- Optional Dashboard (simple static web app)

## Architecture

1. `device-simulator` publishes telemetry to `iot/devices/{deviceId}/telemetry`.
2. `mosquitto` broker receives and routes MQTT messages.
3. `api-gateway` subscribes to telemetry topics, validates payloads, and stores readings in SQLite.
4. REST endpoints expose health and latest/history readings.
5. `dashboard` reads data from API endpoints.

## Prerequisites

- Git
- Node.js LTS (18+)
- Docker Desktop (with Compose)

## Quick Start

### 1) Start infrastructure

```bash
cd infra
docker compose up -d
```

### 2) Start API Gateway

```bash
cd api-gateway
copy .env.example .env
npm install
npm run dev
```

### 3) Start Device Simulator

```bash
cd device-simulator
copy .env.example .env
npm install
npm run dev
```

### 4) Open Dashboard

Open `dashboard/index.html` in browser (or serve it with any static server).

## Validation Checklist

- Broker running: `docker ps` shows `iot-mosquitto`.
- Simulator publishing: logs show telemetry every 2s.
- API health: `GET http://localhost:3000/health` returns `ok`.
- Latest reading: `GET http://localhost:3000/readings/latest?deviceId=dev-001` returns JSON.
- Auth check: missing `x-api-key` on protected routes returns `401`.

## Default Topics

- Telemetry publish: `iot/devices/dev-001/telemetry`
- API subscription: `iot/devices/+/telemetry`

## Security Note

This starter uses API key auth for REST endpoints and anonymous MQTT locally.
For production, add TLS, broker auth (users + ACL), secret management, and audit logging.
## One-Command Operations (Windows PowerShell)

Start all services:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-all.ps1
```

Stop all services:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\stop-all.ps1
```

Check status:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\status.ps1
```

Tip: use `-NoInstall` with start script if dependencies are already installed:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-all.ps1 -NoInstall
```

## Frontend Demo Video

[![Watch the frontend demo](https://img.youtube.com/vi/CzZc8t8pEJc/hqdefault.jpg)](https://youtu.be/CzZc8t8pEJc)

Direct link: https://youtu.be/CzZc8t8pEJc

