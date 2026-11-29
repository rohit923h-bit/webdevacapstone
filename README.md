# HireHub – Job Portal (MERN Stack Capstone Project #5)

A full-stack MERN job portal where **recruiters** post and manage jobs, **candidates** search, apply (with one-application-per-job enforcement), manage resume profiles, and receive **live real-time Socket.IO notifications** whenever their application status changes (`applied` → `shortlisted` / `rejected` / `hired`), and **admins** oversee platform analytics and moderation.

## Tech Stack

- **Backend**: Node.js, Express, Mongoose (MongoDB), `dotenv`, `bcrypt`, `jsonwebtoken` (JWT access + refresh tokens), `socket.io`
- **Frontend**: React 18, `react-router-dom` v6, native **Fetch API** (with automatic refresh-token rotation), **Context API** (`AuthContext`, `SocketContext`), `socket.io-client`, Tailwind CSS, Vite

## Project Structure

```text
hirehub/
├── docs/
│   └── DATABASE_SCHEMA.md          # ER diagram, collections, indexes & aggregations
├── postman/
│   ├── HireHub_API.postman_collection.json
│   └── HireHub.postman_environment.json
├── server/                         # MVC Backend
│   ├── config/                     # env.js, db.js
│   ├── controllers/                # auth, user, job, application, notification, admin
│   ├── middleware/                 # protect, authorize (RBAC), errorHandler, validateObjectId
│   ├── models/                     # User, Job, Application, Notification
│   ├── routes/                     # Modular Express routers
│   ├── sockets/                    # Socket.IO JWT handshake & user room emitters
│   ├── utils/                      # AppError, asyncHandler, tokenUtils, seed.js
│   ├── tests/                      # Automated API + Socket.IO integration tests
│   ├── .env.example
│   ├── app.js
│   └── server.js
└── client/                         # React Frontend
    ├── src/
    │   ├── components/             # Navbar, ProtectedRoute, JobCard, ApplyModal, StatusBadge, ToastContainer
    │   ├── context/                # AuthContext, SocketContext
    │   ├── pages/                  # Jobs, JobDetail, Login, Register, Profile, Applications, Recruiter, Admin
    │   └── utils/api.js            # Native Fetch API client with 401 refresh retry
    └── .env.example
```

## Setup & Running Locally

### 1. Configure Environment Variables

Create `hirehub/server/.env` from `hirehub/server/.env.example`:

```bash
cp hirehub/server/.env.example hirehub/server/.env
```

#### Backend Environment Variables (`hirehub/server/.env`)

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `PORT` | Express + Socket.IO server port | `5000` |
| `NODE_ENV` | Environment mode (`development`, `production`, `test`) | `development` |
| `MONGO_URI` | MongoDB connection string (Atlas or local `mongod`) | `mongodb://127.0.0.1:27017/hirehub` |
| `USE_MEMORY_DB` | Set `true` to run zero-install in-memory MongoDB (`mongodb-memory-server`) for local dev | `false` |
| `JWT_ACCESS_SECRET` | Secret key for signing short-lived access tokens | Strong random string |
| `JWT_REFRESH_SECRET` | Secret key for signing refresh tokens | Strong random string |
| `JWT_ACCESS_EXPIRES_IN` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token lifetime | `7d` |
| `CLIENT_URL` | Allowed CORS origin(s) for React frontend | `http://localhost:5173` |

> **Security note**: `.env` is listed in `.gitignore` and must never be committed to Git.

#### Frontend Environment Variables (`hirehub/client/.env`, optional)

| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_URL` | Backend REST API base URL | `http://localhost:5000/api` |
| `VITE_SOCKET_URL` | Backend Socket.IO server URL | `http://localhost:5000` |

### 2. Install Dependencies

```bash
cd hirehub/server && npm install
cd ../client && npm install
```

### 3. Seed Sample Data (Optional when using persistent MongoDB)

```bash
cd hirehub/server
npm run seed
```

> When `USE_MEMORY_DB=true` is enabled in development, the server automatically seeds demo data on startup.

### 4. Start Backend & Frontend

```bash
# Terminal 1 – Backend (http://localhost:5000)
cd hirehub/server
npm run dev

# Terminal 2 – Frontend (http://localhost:5173)
cd hirehub/client
npm run dev
```

### 5. Run Automated Tests

```bash
cd hirehub/server
npm test
```

## Demo Accounts (Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Candidate** | `candidate@hirehub.dev` | `Password123!` |
| **Recruiter** | `recruiter@hirehub.dev` | `Password123!` |
| **Admin** | `admin@hirehub.dev` | `Password123!` |

## REST API Documentation

Base URL: `http://localhost:5000/api`

### Auth (`/api/auth`)
- `POST /register` — Register a `candidate` or `recruiter` (bcrypt hashed password, returns JWT access + refresh tokens)
- `POST /login` — Authenticate and receive JWT access + refresh tokens
- `POST /refresh` — Rotate refresh token and issue a fresh access token
- `POST /logout` — Revoke refresh token
- `GET /me` — Get currently authenticated user *(Protected)*

### Users & Profile (`/api/users`)
- `GET /profile` — Get own profile *(Protected)*
- `PUT /profile` — Update name, recruiter company, or candidate profile (`headline`, `bio`, `skills`, `experienceYears`, `location`, `phone`, `resumeText`, `resumeLink`, `portfolioUrl`) *(Protected)*
- `GET /candidates/:id` — View candidate profile *(Protected, Roles: `recruiter`, `admin`)*

### Jobs (`/api/jobs`)
- `GET /` — Public job search with query params `title`, `search`, `location`, `type`, `experienceLevel`, `status`, `sort`, `page`, `limit`
- `GET /:id` — Get single job details
- `GET /recruiter/mine` — List jobs posted by logged-in recruiter *(Protected, Roles: `recruiter`, `admin`)*
- `POST /` — Create a job posting *(Protected, Roles: `recruiter`, `admin`)*
- `PUT /:id` — Update owned job *(Protected, Roles: `recruiter`, `admin`)*
- `DELETE /:id` — Delete owned job & cascade applications *(Protected, Roles: `recruiter`, `admin`)*

### Applications & Aggregation Dashboard (`/api/applications`)
- `POST /` — Apply to a job (enforces unique `{ job, candidate }` index → `409 Conflict` on duplicate) *(Protected, Role: `candidate`)*
- `GET /me` — Candidate's submitted applications with optional `status` filter *(Protected, Role: `candidate`)*
- `GET /recruiter/dashboard` — **MongoDB Aggregation** returning status counts & applications per job *(Protected, Roles: `recruiter`, `admin`)*
- `GET /job/:jobId` — List applicants for a job *(Protected, Roles: `recruiter`, `admin`)*
- `PATCH /:id/status` — Update status (`applied`, `shortlisted`, `rejected`, `hired`), persist `Notification`, and emit live Socket.IO event *(Protected, Roles: `recruiter`, `admin`)*

### Notifications (`/api/notifications`)
- `GET /` — Fetch notifications & unread count *(Protected)*
- `PATCH /read-all` — Mark all notifications as read *(Protected)*
- `PATCH /:id/read` — Mark single notification as read *(Protected)*

### Admin (`/api/admin`)
- `GET /analytics` — Platform-wide aggregation pipelines *(Protected, Role: `admin`)*
- `GET /users` — List all users *(Protected, Role: `admin`)*
- `PATCH /users/:id/status` — Activate/deactivate a user *(Protected, Role: `admin`)*
- `GET /jobs` — List all jobs with applicant counts *(Protected, Role: `admin`)*

## Socket.IO Events

- **Handshake Auth**: Client connects with `auth: { token: accessToken }`. Server verifies JWT and joins room `user:<userId>`.
- **`notification:new`**: Emitted to candidate on status change (and to recruiter on new application).
- **`application:statusUpdated`**: Emitted to candidate with updated `applicationId`, `status`, `recruiterNotes`, and `notification` so the UI updates live.

## Postman Collection

Import `hirehub/postman/HireHub_API.postman_collection.json` and `hirehub/postman/HireHub.postman_environment.json` into Postman. Login requests include test scripts that automatically store JWT tokens and IDs into collection variables.
