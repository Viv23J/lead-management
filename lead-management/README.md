# ⚡ LeadFlow — Mini Lead Management System

A full-stack Lead Management System built with **Node.js + PostgreSQL + React.js**, featuring JWT authentication, role-based access control, auto-assignment of leads, activity logging, and email notifications.

---

## 📋 Table of Contents

- [Tech Stack](#tech-stack)
- [Features](#features)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Environment Configuration](#environment-configuration)
- [Database Setup](#database-setup)
- [Running the App](#running-the-app)
- [API Documentation](#api-documentation)
- [Architecture Overview](#architecture-overview)
- [Assumptions & Tradeoffs](#assumptions--tradeoffs)

---

## 🛠 Tech Stack

| Layer      | Technology                                      |
|------------|-------------------------------------------------|
| Backend    | Node.js, Express.js                             |
| Database   | PostgreSQL                                      |
| Frontend   | React.js, Zustand, React Router v6              |
| Auth       | JWT (access + refresh tokens), bcryptjs         |
| Email      | Nodemailer (SMTP)                               |
| Logging    | Winston                                         |
| Rate limit | express-rate-limit                              |
| Docker     | Docker + Docker Compose                         |

---

## ✅ Features

- 🔐 JWT authentication with refresh token rotation
- 👥 Role-based access: **Admin**, **Manager**, **Agent**
- 📋 Full lead CRUD with pagination, search, sorting, filtering
- ⚡ **Auto-assignment** via round-robin (concurrency-safe with `SELECT FOR UPDATE`)
- 🔄 Manual reassignment by managers/admins
- 📜 Activity logs per lead (created, updated, assigned, status changed)
- 📧 Email notifications on lead assignment (Nodemailer)
- 📊 Dashboard with stats, status/source breakdown, recent activity
- 🛡️ Rate limiting on all routes (stricter on auth)
- 🐳 Docker + Docker Compose setup

---

## 📁 Project Structure

```
lead-management/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Request handlers
│   │   ├── services/        # Business logic
│   │   ├── middleware/      # Auth, error handling, validation
│   │   ├── routes/          # Express route definitions
│   │   ├── db/              # DB connection pool + migration
│   │   └── utils/           # Logger, email, JWT helpers, response helpers
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Page-level components
│   │   ├── services/        # Axios API calls
│   │   ├── store/           # Zustand state management
│   │   └── App.js
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## ⚙️ Setup Instructions

### Prerequisites
- Node.js v18+
- PostgreSQL 14+ (or use [Supabase](https://supabase.com) for free cloud DB)
- npm or yarn

### 1. Clone the repository
```bash
git clone https://github.com/YOUR_USERNAME/lead-management.git
cd lead-management
```

---

## 🔐 Environment Configuration

### Backend (`backend/.env`)
```bash
cp backend/.env.example backend/.env
```
Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=lead_management
DB_USER=postgres
DB_PASSWORD=yourpassword

# JWT
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRES_IN=7d

# Email (Gmail SMTP example)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=your@gmail.com

# CORS
FRONTEND_URL=http://localhost:3000
```

> **Gmail tip:** Enable 2FA → generate an App Password → use it as `SMTP_PASS`

### Frontend (`frontend/.env`)
```bash
cp frontend/.env.example frontend/.env
```
```env
REACT_APP_API_URL=http://localhost:5000/api
```

---

## 🗄️ Database Setup

### Option A — Local PostgreSQL
```bash
# Create database
psql -U postgres -c "CREATE DATABASE lead_management;"

# Run migration
cd backend
npm install
npm run migrate
```

### Option B — Supabase (Free Cloud DB)
1. Go to [supabase.com](https://supabase.com) → New Project
2. Settings → Database → copy the connection string
3. Fill `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` in `.env`
4. Run `npm run migrate`

### Database Schema (Summary)

| Table                       | Purpose                             |
|-----------------------------|-------------------------------------|
| `users`                     | System users (admin/manager/agent)  |
| `leads`                     | Lead records                        |
| `activity_logs`             | Audit trail for all lead events     |
| `refresh_tokens`            | JWT refresh token store             |
| `agent_assignment_counter`  | Round-robin assignment tracking     |

---

## 🚀 Running the App

### Without Docker

```bash
# Backend
cd backend
npm install
npm run dev      # Runs on http://localhost:5000

# Frontend (new terminal)
cd frontend
npm install
npm start        # Runs on http://localhost:3000
```

### With Docker
```bash
docker-compose up --build
```
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Health check: http://localhost:5000/health

---

## 📡 API Documentation

Base URL: `http://localhost:5000/api`

All protected routes require: `Authorization: Bearer <accessToken>`

### Auth

| Method | Endpoint         | Access  | Description           |
|--------|------------------|---------|-----------------------|
| POST   | /auth/register   | Public  | Register user         |
| POST   | /auth/login      | Public  | Login, get tokens     |
| POST   | /auth/refresh    | Public  | Refresh access token  |
| POST   | /auth/logout     | Public  | Invalidate token      |
| GET    | /auth/profile    | Private | Get current user info |

**Register body:**
```json
{ "name": "John", "email": "john@example.com", "password": "secret123", "role": "agent" }
```

**Login body:**
```json
{ "email": "john@example.com", "password": "secret123" }
```

**Login response:**
```json
{
  "success": true,
  "data": {
    "user": { "id": "...", "name": "John", "role": "agent" },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

---

### Leads

| Method | Endpoint               | Access            | Description              |
|--------|------------------------|-------------------|--------------------------|
| POST   | /leads                 | Admin, Manager    | Create lead (auto-assign)|
| GET    | /leads                 | All               | List leads (paginated)   |
| GET    | /leads/:id             | All               | Get lead by ID           |
| PUT    | /leads/:id             | All               | Update lead              |
| DELETE | /leads/:id             | Admin, Manager    | Delete lead              |
| PATCH  | /leads/:id/assign      | Admin, Manager    | Manually reassign lead   |
| GET    | /leads/:id/activity    | All               | Lead activity log        |

**Query params for GET /leads:**
```
?page=1&limit=10&search=john&status=new&source=website&sortBy=created_at&sortOrder=DESC
```

**Create lead body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+919876543210",
  "source": "website",
  "status": "new",
  "notes": "Interested in product demo"
}
```

---

### Users

| Method | Endpoint                   | Access  | Description              |
|--------|----------------------------|---------|--------------------------|
| GET    | /users/dashboard           | All     | Dashboard stats          |
| GET    | /users/agents              | Admin+  | List agents with stats   |
| GET    | /users                     | Admin   | All users                |
| PATCH  | /users/:id/toggle-status   | Admin   | Activate/deactivate user |

---

## 🏗️ Architecture Overview

### Authentication Flow
1. User logs in → server verifies password → issues `accessToken` (15m) + `refreshToken` (7d)
2. Frontend stores both in `localStorage`
3. Every API request sends `Authorization: Bearer <accessToken>`
4. On 401, Axios interceptor auto-calls `/auth/refresh` with the refresh token
5. Refresh tokens are rotated on use (old token deleted, new one issued)
6. Logout deletes the refresh token from DB

### Lead Assignment Logic
- **Strategy:** Round-robin (default)
- Implementation: `agent_assignment_counter` table tracks `lead_count` and `last_assigned_at`
- Uses PostgreSQL `SELECT FOR UPDATE SKIP LOCKED` to safely handle concurrent requests
- The agent with the oldest `last_assigned_at` is selected — guaranteeing fair distribution even after restarts
- Easily extendable: a `least_loaded` strategy (fewest active leads) is also implemented, switchable by changing the strategy parameter

### Role-Based Access
| Action               | Admin | Manager | Agent |
|----------------------|-------|---------|-------|
| Create lead          | ✅    | ✅      | ❌    |
| View all leads       | ✅    | ✅      | ❌    |
| View own leads       | ✅    | ✅      | ✅    |
| Edit lead            | ✅    | ✅      | ✅    |
| Delete lead          | ✅    | ✅      | ❌    |
| Reassign lead        | ✅    | ✅      | ❌    |
| Manage users         | ✅    | ❌      | ❌    |

---

## 💭 Assumptions & Tradeoffs

### Assumptions
- Only managers/admins can **create** leads; agents can only update leads assigned to them
- Auto-assignment only targets `active` agents with role `agent`
- Email sending is non-blocking (failures are logged, not thrown)
- Refresh tokens are stored in the DB for revocability

### Tradeoffs
- **Access tokens in localStorage** — simpler implementation; httpOnly cookies would be more secure in production
- **Round-robin vs least-loaded** — round-robin is the default; it's simpler and fairer for equal-capacity agents; least-loaded is available as an alternative
- **No Redis** — assignment counters use PostgreSQL with row-level locking; Redis would give better performance at scale but adds infrastructure complexity
- **Single-file migration** — simple for this scope; a proper migration tool (e.g., db-migrate, Flyway) would be better for production
- **Email in-process** — for scale, email should be moved to a background job queue (BullMQ + Redis)
