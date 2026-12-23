# Ecotrackify

**Make mindful choices feel effortless.**  
Ecotrackify is a full-stack sustainability and carbon footprint tracking platform designed to help individuals log daily environmental activity, track personal sustainability goals, discover eco-friendly practices, and connect with a mindful community.

---

## Architecture & Project Structure

```text
eco-tracify/
├── backend/                      # Express + Mongoose REST API (/api/v1)
│   ├── .env.example              # Environment template
│   └── src/
│       ├── config/
│       │   ├── env.js            # Validated env & optional emission factors
│       │   └── database.js       # MongoDB connection pool & shutdown
│       ├── controllers/          # Thin HTTP request/response handlers
│       ├── middleware/           # Auth (JWT), rate limiting, error handler
│       ├── models/               # Mongoose schemas (User, CarbonFootprint, etc.)
│       ├── routes/               # Modular v1 route definitions
│       ├── services/             # Business logic & aggregations
│       ├── utils/                # AppError, asyncHandler, jwt, pagination
│       ├── validators/           # Request payload validation
│       ├── app.js                # Express app, CORS, /health, /api/v1
│       └── server.js             # Server bootstrap & graceful shutdown
│
└── frontend/                     # React 19 + Vite + Tailwind CSS v4
    └── src/
        ├── assets/               # Static media assets
        ├── components/
        │   ├── layout/           # AppShell (navigation, notifications, profile)
        │   └── ui/               # Reusable primitives (Button, InputField, Icon, etc.)
        ├── context/              # AuthProvider & AuthContext
        ├── features/
        │   ├── auth/             # Split-screen auth, bento preview, forgot/reset password
        │   ├── dashboard/        # Overview, interactive daily graph & reduction tips
        │   ├── carbon/           # Carbon footprint logger, summary & history
        │   ├── goals/            # Sustainability goals & progress sliders
        │   ├── practices/        # Searchable eco-friendly tips
        │   ├── community/        # Community feed, likes & post management
        │   ├── notifications/    # Real-time notification bell & read-all
        │   └── profile/          # Profile email & lifetime stats modal
        ├── hooks/                # useAuth
        ├── services/             # apiClient (/api/v1), authService, ecotrackifyService
        ├── styles/               # Design tokens & motion keyframes
        └── utils/                # Client-side validation & password strength
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ (tested on Node 24)
- **MongoDB** (local instance or MongoDB Atlas)

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Configure `backend/.env`:
| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API port (default `5000`) |
| `CLIENT_ORIGIN` | No | Comma-separated allowed CORS origins (default `http://localhost:5173`) |
| `MONGODB_URI` | **Yes** | MongoDB connection string |
| `JWT_SECRET` | **Yes** | Long random secret for signing JWTs |
| `JWT_EXPIRES_IN` | No | Token lifetime (default `7d`) |
| `EF_TRANSPORTATION` | No | Optional emission factor for transportation |
| `EF_ENERGY` | No | Optional emission factor for energy consumption |
| `EF_WASTE` | No | Optional emission factor for waste disposal |

> **Note:** `emissions` (`{ transportation, energy, waste, total }`) is computed only when **all three** `EF_*` variables are configured; otherwise `emissions` is `null`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Optionally set `VITE_API_URL` in `frontend/.env` (defaults to `http://localhost:5000`).

---

## API Reference

### Health
- `GET /health` *(outside `/api/v1`)* → `200 { status: "ok" }`

### Auth (`/api/v1/auth` — rate-limited 100 req / 15 min / IP)
- `POST /api/v1/auth/register` — `{ name?, email, password }` → `201 { message, token, user }`
- `POST /api/v1/auth/login` — `{ email, password }` → `200 { message, token, user }`
- `POST /api/v1/auth/forgot-password` — `{ email }` → `200 { message }` *(+ `resetToken` in non-production)*
- `POST /api/v1/auth/reset-password/:token` — `{ password }` → `200 { message }`
- `GET /api/v1/auth/me` *(Bearer)* → `200 { user }`
- `POST /api/v1/auth/logout` *(Bearer)* → `200 { message }`

### Profile (`/api/v1/profile`, Bearer required)
- `GET /api/v1/profile` → `200 { email, carbonFootprint, sustainabilityGoals }`
- `PUT /api/v1/profile` — `{ email }` → `200 { email, carbonFootprint, sustainabilityGoals }` (`409` if taken)
- `GET /api/v1/profile/stats` → `200 { goalsTotal, goalsCompleted, averageGoalProgress, carbonRecords, practicesShared, postsPublished, likesReceived }`

### Carbon Footprint (`/api/v1/carbon-footprint`, Bearer required)
- `POST /api/v1/carbon-footprint` — `{ transportation, energyConsumption, wasteDisposal, notes? }` → `201 { message, carbonFootprint }`
- `GET /api/v1/carbon-footprint?page=&limit=` → `200 { records, pagination }`
- `GET /api/v1/carbon-footprint/summary` → `200 { recordCount, totals, factorsConfigured, emissions, latest, trend }`
- `GET /api/v1/carbon-footprint/:id` → `200 { carbonFootprint }`
- `PUT /api/v1/carbon-footprint/:id` → `200 { message, carbonFootprint }`
- `DELETE /api/v1/carbon-footprint/:id` → `204`

### Sustainability Goals (`/api/v1/sustainability-goals`, Bearer required)
- `POST /api/v1/sustainability-goals` — `{ goals: [{ goal }] }` → `201 { message, sustainabilityGoals }` (`409` if duplicate)
- `GET /api/v1/sustainability-goals` → `200 { sustainabilityGoals }`
- `PUT /api/v1/sustainability-goals` — `{ goals: [{ id, goal?, progress? }] }` → `200 { message, sustainabilityGoals }`
- `GET /api/v1/sustainability-goals/:id` → `200 { goal }`
- `PATCH /api/v1/sustainability-goals/:id/progress` — `{ progress }` → `200 { message, goal }` *(creates notification at 100)*
- `DELETE /api/v1/sustainability-goals/:id` → `204`

### Eco-Friendly Practices (`/api/v1/eco-friendly-practices`, Bearer required)
- `GET /api/v1/eco-friendly-practices?search=&page=&limit=` → `200 { practices, pagination }`
- `POST /api/v1/eco-friendly-practices` — `{ tip }` *(5–500 chars)* → `201 { message, practice }` (`409` if duplicate)

### Community (`/api/v1/community`, Bearer required)
- `GET /api/v1/community/posts?page=&limit=` → `200 { posts, pagination }`
- `POST /api/v1/community/posts` — `{ content }` *(3–1000 chars)* → `201 { message, post }`
- `PUT /api/v1/community/posts/:id` — `{ content }` → `200 { message, post }` (`403` if not owner)
- `DELETE /api/v1/community/posts/:id` → `204` (`403` if not owner)
- `POST /api/v1/community/posts/:id/likes` → `200 { post }` *(toggles like & notifies author)*

### Notifications (`/api/v1/notifications`, Bearer required)
- `GET /api/v1/notifications?page=&limit=` → `200 { notifications, unreadCount, pagination }`
- `PATCH /api/v1/notifications/read-all` → `200 { updated }`

---

## Scripts
- **Frontend**: `npm run dev`, `npm run build`, `npm run lint`
- **Backend**: `npm run dev`, `npm start`
