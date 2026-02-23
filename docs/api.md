# API Gateway Docs

## Endpoints

- `GET /health`
- `GET /readings/latest?deviceId=dev-001` (requires `x-api-key`)
- `GET /readings/history?deviceId=dev-001&limit=50` (requires `x-api-key`)

## Example Requests

```bash
curl http://localhost:3000/health

curl -H "x-api-key: change-this-api-key" "http://localhost:3000/readings/latest?deviceId=dev-001"
```