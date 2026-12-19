# Bazaario Backend

Production-grade REST API + WebSocket server for the Bazaario hyperlocal marketplace.

**Stack:** Node.js 20 · Express · TypeScript · PostgreSQL 16 · Redis 7 · Socket.io · Nginx · Docker · PM2

---

## Quick Start (Local Dev)

### 1. Prerequisites
- Node.js 20+
- Docker Desktop

### 2. Setup

```bash
cd Bazaario_Backend

# Copy env file and fill in values
cp .env.example .env

# Install dependencies
npm install
```

### 3. Start services (PostgreSQL + Redis)

```bash
docker compose up -d postgres redis
```

### 4. Run migrations

```bash
npm run migrate:up
```

Migrations seed the canonical shop categories and add the KYC asset metadata required for private document delivery, including on existing deployments. Apply all migrations before deploying the updated API.

### 5. Seed reference data

```bash
# Refresh canonical reference categories. This does not create demo users, shops, or orders.
npm run db:seed
```

To provision the first administrator, set `BOOTSTRAP_ADMIN_NAME`, `BOOTSTRAP_ADMIN_EMAIL`, and a unique `BOOTSTRAP_ADMIN_PASSWORD` (12-72 UTF-8 bytes) in a secure environment, then run `npm run admin:bootstrap`. The command refuses to run once any admin exists; do not keep bootstrap credentials in deployment environments after provisioning.

### Google sign-in and image uploads

Set `GOOGLE_CLIENT_ID` in the backend environment and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in the frontend environment to the same Google OAuth Web client ID. Add each frontend origin (for example `http://localhost:3000` and your production domain) to the OAuth client's authorized JavaScript origins. The Google client secret is not used by this ID-token flow and must never be exposed to the browser.

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in the backend environment to enable image uploads. Keep the API secret server-side only. Product, shop-cover, and seller-verification image uploads are validated and sent to Cloudinary by the backend. Seller identity and bank-proof documents use authenticated Cloudinary delivery; admin review links are signed and expire after five minutes. Older sensitive documents without private asset metadata require re-upload. Rotate any OAuth or Cloudinary secret that has been shared publicly.

### 6. Start dev server

```bash
npm run dev
# API: http://localhost:5000
# Health: http://localhost:5000/health
```

---

## Production Deployment

### Docker Compose (all services)

```bash
# Copy and fill production env
cp .env.example .env

# Build and start all services (API x4, Postgres, Redis, Nginx)
docker compose -f docker-compose.prod.yml up -d --build

# Run migrations inside container
docker compose -f docker-compose.prod.yml exec api npm run migrate:up

# Reload Nginx after SSL cert setup
docker compose -f docker-compose.prod.yml exec nginx nginx -s reload
```

### PM2 (without Docker)

```bash
npm run build
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup
```

---

## API Overview

Base URL: `https://api.bazaario.com/api/v1`

| Module | Prefix |
|--------|--------|
| Auth | `/auth` |
| Users | `/users` |
| Shops | `/shops` |
| Products | `/products` |
| Search | `/search` |
| Cart | `/cart` |
| Orders | `/orders` |
| Payments | `/payments` |
| Messages | `/messages` |
| Categories | `/categories` |
| Seller | `/seller` |
| Admin | `/admin` |
| Rental | `/rental` |

All responses follow the standard shape:

```json
{ "success": true, "data": {}, "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 } }
{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human readable message" } }
```

---

## Real-time (Socket.io)

Connect to `wss://api.bazaario.com` with JWT in handshake:

```js
const socket = io('https://api.bazaario.com/chat', {
  auth: { token: '<accessToken>' }
});

socket.emit('join_conversation', { shopId: 'uuid' });
socket.emit('send_message', { shopId: 'uuid', content: 'Hello!' });
socket.on('new_message', (msg) => console.log(msg));
```

Namespaces: `/chat` (messaging), `/notifications` (order updates, alerts)

---

## Environment Variables

See `.env.example` for all required variables.

Key ones:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET` | Min 32 chars, random |
| `RAZORPAY_KEY_ID` | Razorpay key |
| `RAZORPAY_KEY_SECRET` | Razorpay secret |
| `GOOGLE_CLIENT_ID` | For Google OAuth |
| `CORS_ORIGIN` | Comma-separated allowed origins |

---
