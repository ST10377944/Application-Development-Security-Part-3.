# SpendSmart — Personal Expense Tracker

A full-stack, secure personal finance tracking application built with React (Vite), Express.js, and SQLite.

## Features

### Core
- **User Authentication** — JWT stored in httpOnly cookie, bcrypt password hashing (cost 12), RegEx input whitelisting
- **Monthly Budgets** — Set total and per-category spending limits
- **Expense Tracking** — CRUD expenses with amount, category, date, description, and optional receipt photo upload
- **Date-Range Filtering** — View expenses and summaries for any custom period
- **Analytics** — Stacked bar chart, line trend chart, and doughnut category breakdown (Chart.js)
- **Progress Dashboard** — Monthly budget progress bars; overspending categories highlighted in red
- **Gamification** — Badges for 7-day logging streak and 3-month budget compliance
- **Spending Alerts** — Configurable percentage-threshold alerts per category or total budget
- **CSV Export** — Download expenses for any date range

### Extra Features (POE additions)
- **Recurring Expenses** — Mark expenses as weekly/monthly recurring
- **Dark editorial UI** — Distinctive Syne + DM Sans design with electric purple accent
- **Admin User Management** — Only admins can create/delete users (no open registration)
- **Spending Alerts** — Real-time threshold warnings on dashboard

### Security (Task 3)
- **Helmet.js** — Secure HTTP headers
- **Rate limiting** — 200 req/15 min globally; 20 req/15 min on login
- **CSRF** — SameSite=Strict cookie policy (stateless JWT approach)
- **Parameterized queries** — All DB queries use better-sqlite3 prepared statements
- **XSS prevention** — `xss` library sanitizes all user text input
- **Input whitelisting** — `express-validator` with strict RegEx patterns on all endpoints
- **Multer** — File type (MIME + ext) and size (5 MB) validation on uploads
- **No open signup** — Two pre-seeded users; only admins can create new accounts
- **httpOnly cookie** — JWT never accessible to JavaScript
- **CircleCI + SonarCloud** — CI pipeline runs on every push; SonarQube scans for code smells and security hotspots

---

## Tech Stack

| Layer      | Technology                                  |
|------------|---------------------------------------------|
| Frontend   | React 18, Vite, React Router, Chart.js      |
| Backend    | Node.js, Express.js                          |
| Database   | SQLite via better-sqlite3                   |
| Auth       | JWT (httpOnly cookie), bcrypt               |
| Upload     | Multer                                      |
| Security   | Helmet, express-rate-limit, express-validator, xss |
| CI/CD      | CircleCI + SonarCloud                       |

---

## Prerequisites

- Node.js ≥ 18
- npm ≥ 9

---

## Setup Instructions

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd expense-tracker
```

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env — set a strong JWT_SECRET (min 32 random chars)
npm install
npm run seed          # Creates DB + 2 demo users + sample data
npm run dev           # Starts API on http://localhost:5000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev           # Starts Vite on http://localhost:5173
```

Open http://localhost:5173 in your browser.

---

## Demo Credentials

| Username | Password     | Role  |
|----------|--------------|-------|
| admin    | Admin@123!   | admin |
| johndoe  | User@123!    | user  |

---

## Environment Variables

```env
PORT=5000
JWT_SECRET=<long-random-string-min-32-chars>
JWT_EXPIRES_IN=7d
NODE_ENV=development
FORCE_HTTPS=false
UPLOAD_DIR=uploads
MAX_FILE_SIZE=5242880
```

---

## HTTPS Setup (optional, for production-like local testing)

```bash
# Install mkcert
brew install mkcert           # macOS
choco install mkcert          # Windows
sudo apt install mkcert       # Linux

mkcert -install
mkcert localhost

# Configure backend to use HTTPS
# Update server.js to use https.createServer with the generated certs
```

---

## API Routes

### Auth
| Method | Route              | Auth     | Description                  |
|--------|--------------------|----------|------------------------------|
| POST   | /api/auth/login    | Public   | Login, sets httpOnly cookie  |
| POST   | /api/auth/logout   | Public   | Clears cookie                |
| GET    | /api/auth/me       | Required | Current user info            |
| GET    | /api/auth/users    | Admin    | List all users               |
| POST   | /api/auth/users    | Admin    | Create new user              |
| DELETE | /api/auth/users/:id| Admin    | Delete user                  |

### Expenses
| Method | Route                         | Description                         |
|--------|-------------------------------|-------------------------------------|
| GET    | /api/expenses?from=&to=       | List expenses (with optional filter)|
| GET    | /api/expenses/summary?from=&to=| Category totals                     |
| GET    | /api/expenses/daily?from=&to= | Daily totals by category (graph)    |
| GET    | /api/expenses/export?from=&to=| CSV download                        |
| POST   | /api/expenses                 | Create expense (multipart/form-data)|
| PUT    | /api/expenses/:id             | Update expense                      |
| DELETE | /api/expenses/:id             | Delete expense                      |
| GET    | /api/expenses/receipt/:file   | Serve receipt image                 |

### Budgets
| Method | Route                          | Description             |
|--------|--------------------------------|-------------------------|
| GET    | /api/budgets/:month            | Get budget + progress   |
| PUT    | /api/budgets                   | Set/update total budget |
| PUT    | /api/budgets/category          | Set/update cat budget   |
| DELETE | /api/budgets/category/:month/:cat| Remove cat limit      |

### Badges & Alerts
| Method | Route                   | Description              |
|--------|-------------------------|--------------------------|
| GET    | /api/badges             | User's earned badges     |
| GET    | /api/badges/alerts      | Triggered alerts         |
| POST   | /api/badges/alerts      | Create alert             |
| DELETE | /api/badges/alerts/:id  | Delete alert             |

---

## CircleCI / SonarCloud Setup

1. Push this repo to GitHub
2. Connect at https://app.circleci.com → "Set Up Project"
3. In SonarCloud (https://sonarcloud.io), create a new project linked to the GitHub repo
4. Add `SONAR_TOKEN` as an environment variable in CircleCI project settings
5. The pipeline will run on every push: install → build → SonarQube scan

---

## Video Demonstration

> **TODO**: Record a walkthrough with OBS Studio covering:
> - Login with both users
> - Adding expenses with receipt photo
> - Setting monthly + category budgets
> - Analytics charts with date range
> - Badge earning demo
> - Admin panel user creation
>
> Upload as unlisted to YouTube and add link here:
>
> **YouTube Demo**: [INSERT LINK HERE]

---

## Folder Structure

```
expense-tracker/
├── backend/
│   ├── db/
│   │   ├── database.js       # SQLite schema + init
│   │   └── seed.js           # Demo users + sample data
│   ├── middleware/
│   │   ├── auth.js           # JWT verification
│   │   ├── gamification.js   # Badge award logic
│   │   ├── upload.js         # Multer config
│   │   └── validate.js       # RegEx input whitelisting
│   ├── routes/
│   │   ├── auth.js           # Auth endpoints
│   │   ├── badges.js         # Badges + alerts
│   │   ├── budgets.js        # Budget management
│   │   └── expenses.js       # Expense CRUD
│   ├── uploads/              # Receipt photos
│   ├── .env.example
│   ├── package.json
│   └── server.js             # Express entry + security middleware
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout.jsx    # Sidebar navigation
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AdminUsers.jsx
│   │   │   ├── Analytics.jsx
│   │   │   ├── Budgets.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Expenses.jsx
│   │   │   ├── Login.jsx
│   │   │   └── Profile.jsx
│   │   ├── utils/
│   │   │   ├── api.js        # Axios instance
│   │   │   └── format.js     # Currency, dates, categories
│   │   ├── App.jsx
│   │   ├── index.css         # Full design system
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .circleci/
│   └── config.yml            # CI pipeline
├── .gitignore
├── sonar-project.properties
└── README.md
```
