# SafeKid Backend

Backend API for **SafeKid**, a parental-control FYP at COMSATS University Islamabad, Abbottabad Campus. It is a single Node.js/Express service with a PostgreSQL database, used by two clients:

- **Parent portal** (React web app)
- **Child app** (Android)

The full endpoint contract is in [`API.md`](./API.md). The presentation walkthrough is in [`DEMO.md`](./DEMO.md).

## What the backend does (30% milestone)

| Feature | Description |
|---|---|
| Parent accounts | Register and log in, JWT-based |
| Device pairing | Parent generates a 6-digit code (valid 10 minutes, single use); the child app redeems it and receives a device token |
| Policy sync | Parent saves a versioned policy (for example, block the YouTube app); the child fetches it and acknowledges it |
| Policy status | The portal sees `pending`, `applied`, `unsupported` or `failed` for the latest version |
| Usage upload | The child uploads app-usage events in batches; duplicates are ignored, so retries are safe |
| Usage reports | The parent reads a raw list and a per-app summary |

## Tech stack

- Node.js (20 or newer) with ES modules
- Express, Helmet, CORS, express-rate-limit
- PostgreSQL (`pg`)
- Zod (input validation), bcryptjs (password hashing), jsonwebtoken (tokens)
- Jest and Supertest (automated tests)
- Hosting: Render (backend) and Neon (PostgreSQL)

## Project structure

```
safekid-backend/
├── src/
│   ├── app.js                  Express app and route wiring
│   ├── server.js               Startup, environment checks, DB check
│   ├── common/
│   │   ├── db.js               PostgreSQL connection pool
│   │   ├── auth.js             requireAuth('parent' | 'device') middleware
│   │   └── errors.js           AppError and asyncHandler
│   └── modules/
│       ├── auth/               Register and login
│       ├── pairing/            Pairing codes, pairing, device list
│       ├── policy/             Policy versions, fetch, acknowledge, status
│       └── activity/           Usage upload, list and summary
├── migrations/001_init.sql     Database schema
├── tests/                      Jest and Supertest tests
├── API.md                      Endpoint contract
└── DEMO.md                     Demo script
```

## Run it locally

### 1. Requirements

Node.js 20+, PostgreSQL, and Git.

### 2. Install

```bash
git clone <REPO-URL>
cd safekid-backend
npm install
```

### 3. Create the databases

In pgAdmin (or `psql`) create two empty databases: `safekid` (development) and `safekid_test` (tests only). Then run `migrations/001_init.sql` on **both**.

### 4. Environment variables

Copy `.env.example` to `.env` and fill in your values:

```
PORT=3000
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/safekid
TEST_DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/safekid_test
JWT_SECRET=put-a-long-random-string-here
```

Generate a strong secret with:

```bash
node -p "require('crypto').randomBytes(32).toString('hex')"
```

Never commit `.env`.

### 5. Start

```bash
npm run dev      # development, restarts on save
npm start        # production command (used by Render)
```

Check `http://localhost:3000/health`. It should return `{"status":"ok"}`.

### 6. Let other devices on the same Wi-Fi reach it

Run `ipconfig`, note your IPv4 address, set the Wi-Fi network to **Private**, and allow Node.js through Windows Firewall. Others use `http://<your IP>:3000/api/v1` (plain `http`, not `https`).

## Run the tests

```bash
npm test
```

Tests run against `safekid_test` only. The setup refuses any database whose name does not end in `_test`, and every test starts from empty tables. Current result: **31 tests passing in 4 suites** (auth, pairing, policy, usage).

What the tests cover includes expired and reused pairing codes, wrong-role tokens, access to another parent's device, stale policy acknowledgments, invalid policies, and duplicate usage uploads.

## Deployment

| Part | Service | Notes |
|---|---|---|
| Backend | Render web service | Build `npm install`, start `npm start`, free instance |
| Database | Neon PostgreSQL | Run `migrations/001_init.sql` in its SQL Editor |

Environment variables set on Render: `DATABASE_URL` (Neon string ending in `?sslmode=require`), `JWT_SECRET` (a new value, not the local one) and `NODE_ENV=production`. Do not set `PORT`; Render provides it.

Live base URL: `https://<YOUR-SERVICE>.onrender.com/api/v1`

The free Render instance sleeps after a period of inactivity, and the first request afterwards can take around a minute. Open `/health` a couple of minutes before any demo.

Pushing to `main` redeploys automatically.

## Security notes

- Passwords are hashed with bcrypt and never stored in plain text.
- Pairing codes are stored as SHA-256 hashes, expire after 10 minutes, and can be used once. The pairing endpoint is rate-limited.
- Parent tokens and device tokens carry a role, and each route checks it. A device token cannot call parent routes, and a parent token cannot call device routes.
- A parent can only read or change their own devices. Other parents get `404`.
- All input is validated with Zod, and database queries are parameterised.
- Policies are versioned and never edited. An acknowledgment only counts for the latest version.

## Planned next (after the 30% milestone)

- Refresh tokens and token revocation
- FCM "sync available" push signal (polling already works as the fallback)
- Domain-based rules (feasibility-dependent)
- Stricter CORS for the deployed portal origin
- Pagination and request logging

## Team

| Role | Member |
|---|---|
| Backend | Zohaib Khan |
| Android app | Maisam Ali |
| Parent portal | Mehmood Ul Hassan |
| Supervisor | Sana Malik |
