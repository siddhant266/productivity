# 📱 Productivity App

A shared productivity tracking app for two users (User1 + User2), built with:

- **Frontend**: React Native (Expo) + TypeScript + Zustand + Axios
- **Backend**: Node.js + Express + TypeScript + Prisma ORM
- **Database**: PostgreSQL

---

## 📁 Project Structure

```
productivity-app/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          ← DB schema (users, entries, tasks)
│   │   └── seed.ts                ← Seeds User1 + User2
│   ├── src/
│   │   ├── config/
│   │   │   └── prisma.ts          ← Prisma singleton
│   │   ├── controllers/
│   │   │   ├── usersController.ts
│   │   │   ├── entriesController.ts
│   │   │   └── tasksController.ts
│   │   ├── middleware/
│   │   │   └── errorHandler.ts    ← Global error handling
│   │   ├── routes/
│   │   │   ├── users.ts
│   │   │   ├── entries.ts
│   │   │   └── tasks.ts
│   │   └── index.ts               ← Express server entry
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/
    ├── src/
    │   ├── api/
    │   │   └── client.ts          ← Axios instance + API helpers
    │   ├── navigation/
    │   │   └── AppNavigator.tsx   ← React Navigation stack
    │   ├── screens/
    │   │   ├── CalendarScreen.tsx     ← Monthly calendar + highlights
    │   │   ├── UserSelectionScreen.tsx ← Choose User1 or User2
    │   │   └── UserDetailScreen.tsx   ← Hours, remark, tasks
    │   ├── store/
    │   │   └── appStore.ts        ← Zustand global state
    │   └── types/
    │       └── index.ts           ← TypeScript interfaces
    ├── App.tsx
    ├── app.json
    ├── babel.config.js
    ├── package.json
    └── tsconfig.json
```

---

## ⚙️ BACKEND SETUP

### 1. Prerequisites

```bash
# Install Node.js v18+ from https://nodejs.org
node --version   # should be 18+

# Install PostgreSQL 14+ from https://postgresql.org
# macOS: brew install postgresql
# Ubuntu: sudo apt install postgresql
# Windows: use the installer from postgresql.org
```

### 2. Create the database

```bash
# Start PostgreSQL and open the prompt
psql -U postgres

# In the psql shell:
CREATE DATABASE productivity_app;
\q
```

### 3. Install dependencies

```bash
cd productivity-app/backend
npm install
```

### 4. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/productivity_app"
PORT=3000
NODE_ENV=development
```

Replace `YOUR_PASSWORD` with your PostgreSQL password (or leave blank if none: `postgresql://postgres:@localhost:5432/productivity_app`).

### 5. Generate Prisma client

```bash
npx prisma generate
```

### 6. Run database migrations

```bash
npx prisma migrate dev --name init
```

This creates the `users`, `entries`, and `tasks` tables in PostgreSQL.

### 7. Seed the database (creates User1 + User2)

```bash
npx ts-node prisma/seed.ts
```

You should see:
```
🌱 Seeding database...
✅ User: User1 (id: 1)
✅ User: User2 (id: 2)
🎉 Seeded!
```

### 8. Start the server

```bash
npm run dev
```

You should see:
```
✅ DB connected
🚀 Server running on http://localhost:3000
```

### 9. Verify the API

```bash
# Health check
curl http://localhost:3000/health

# List users
curl http://localhost:3000/users

# Get entries for today
curl "http://localhost:3000/entries?date=2024-01-15"
```

---

## 📱 FRONTEND SETUP

### 1. Install Expo CLI

```bash
npm install -g expo-cli
# OR use npx directly (no global install needed)
```

### 2. Install dependencies

```bash
cd productivity-app/frontend
npm install
```

### 3. Configure the backend URL

Open `src/api/client.ts` and set the correct `BASE_URL`:

| Device | URL |
|--------|-----|
| Android Emulator | `http://10.0.2.2:3000` ✅ (already set) |
| iOS Simulator | `http://localhost:3000` |
| Physical Android device | `http://YOUR_LOCAL_IP:3000` |
| Physical iOS device | `http://YOUR_LOCAL_IP:3000` |

To find your local IP:
```bash
# macOS/Linux
ifconfig | grep "inet " | grep -v 127.0.0.1

# Windows
ipconfig | findstr IPv4
```

### 4. Start the app

```bash
# Android emulator (must be running)
npx expo start --android

# iOS simulator (macOS only)
npx expo start --ios

# Scan QR with Expo Go app (physical device)
npx expo start
```

---

## 🗄️ Database Schema

```sql
-- users (fixed: User1 and User2)
CREATE TABLE users (
  id         SERIAL PRIMARY KEY,
  name       TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT now()
);

-- entries (one per user per date)
CREATE TABLE entries (
  id         SERIAL PRIMARY KEY,
  date       TEXT NOT NULL,          -- YYYY-MM-DD
  user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
  hours      FLOAT DEFAULT 0,
  remark     TEXT DEFAULT '',
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP,
  UNIQUE(date, user_id)              -- prevents duplicates
);

-- tasks (Notion-style, linked to an entry)
CREATE TABLE tasks (
  id         SERIAL PRIMARY KEY,
  entry_id   INTEGER REFERENCES entries(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  status     TEXT DEFAULT 'NOT_STARTED',  -- NOT_STARTED | IN_PROGRESS | DONE
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP
);
```

---

## 🔁 API Reference

### Users
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/users` | Get both users |

### Entries
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/entries?date=YYYY-MM-DD` | Get entries for a date (both users) |
| `GET` | `/entries/calendar?month=YYYY-MM` | Get all dates with data for calendar highlights |
| `POST` | `/entries` | Create or update an entry |
| `PUT` | `/entries/:id` | Update hours/remark |

**POST /entries body:**
```json
{
  "date": "2024-01-15",
  "userId": 1,
  "hours": 7.5,
  "remark": "Focused session"
}
```

### Tasks
| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/tasks?entryId=123` | Get tasks for an entry |
| `POST` | `/tasks` | Create a task |
| `PUT` | `/tasks/:id` | Update title/status |
| `DELETE` | `/tasks/:id` | Delete a task |

**POST /tasks body:**
```json
{
  "entryId": 5,
  "title": "Review pull request"
}
```

**PUT /tasks/:id body:**
```json
{
  "status": "IN_PROGRESS"
}
```

---

## 🧭 Navigation Flow

```
CalendarScreen
  └── tap any date
      └── UserSelectionScreen (User1 | User2)
          └── tap a user
              └── UserDetailScreen
                  ├── Hours input (0-24)
                  ├── Remark text area
                  ├── SAVE ENTRY button
                  └── Task list
                      ├── Add task (text input + + button)
                      ├── Tap title → edit modal
                      ├── Tap status badge → cycle status
                      └── × → delete with confirm dialog
```

---

## 🔄 Sync Strategy

- **On screen focus**: CalendarScreen and UserDetailScreen re-fetch from the API
- **After mutations**: Zustand store is updated optimistically with the server response
- **Both users**: See the same data because both read from the same PostgreSQL database

For true real-time sync between two simultaneously active users, add polling (e.g. `setInterval` every 10s) or upgrade to WebSockets (Socket.io).

---

## 🐛 Troubleshooting

| Problem | Fix |
|---------|-----|
| `ECONNREFUSED` on device | Check `BASE_URL` in `src/api/client.ts` — use your machine's local IP |
| `prisma migrate` fails | Check `DATABASE_URL` in `.env` — verify PostgreSQL is running |
| `Cannot find module @prisma/client` | Run `npx prisma generate` |
| App blank screen | Check Metro bundler console; ensure backend is running |
| Tasks not saving | Ensure `SAVE ENTRY` is pressed first to create the entry |

---

## ✅ Checklist

- [ ] PostgreSQL running
- [ ] `productivity_app` database created
- [ ] `.env` configured with correct DB password
- [ ] `npm install` in `/backend`
- [ ] `npx prisma generate && npx prisma migrate dev --name init`
- [ ] `npx ts-node prisma/seed.ts` (User1 + User2 created)
- [ ] `npm run dev` (server on port 3000)
- [ ] `npm install` in `/frontend`
- [ ] `BASE_URL` set correctly in `src/api/client.ts`
- [ ] `npx expo start --android`
