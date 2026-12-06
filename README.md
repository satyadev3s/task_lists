# TaskFlow — Personal Daily, Weekly, Monthly & Yearly To-Do Planner (MERN)

TaskFlow is a full-stack personal planning and to-do management SaaS application built on the **MERN** stack (MongoDB, Express.js, React.js, Node.js). Designed with a clean, Linear-inspired interface, it helps individual users organize tasks across **Daily, Weekly, Monthly, and Yearly** horizons with automatic day-before and same-day reminder notifications and strict per-user data isolation.

---

## Live Demo

> Replace these placeholders after deploying to Vercel and Render (see [DEPLOYMENT.md](./DEPLOYMENT.md)).

- **Frontend (Vercel)**: `https://<your-taskflow-app>.vercel.app`
- **Backend API (Render)**: `https://<your-taskflow-api>.onrender.com/api`
- **Health Check**: `https://<your-taskflow-api>.onrender.com/api/health`

---

## Screenshots

> Add screenshots to `docs/screenshots/` before publishing.

| View | Preview |
| --- | --- |
| **Overview Dashboard** | `![Overview Dashboard](./docs/screenshots/dashboard.png)` |
| **Daily / Weekly / Monthly / Yearly Plans** | `![Plan View](./docs/screenshots/plans.png)` |
| **All Tasks Table** | `![All Tasks Table](./docs/screenshots/all-tasks.png)` |
| **Monthly Calendar** | `![Calendar View](./docs/screenshots/calendar.png)` |

---

## Key Features

- **Daily, Weekly, Monthly & Yearly Plans**: Dedicated plan views (`/plans/daily`, `/plans/weekly`, `/plans/monthly`, `/plans/yearly`) with a unified quick-add composer, circular completion checkboxes, inline progress bars, and active/completed tabs.
- **Smart Due-Date Reminders & Auto-Expiration**:
  - Automatically notifies users **the day before** (`Task due tomorrow`), **on the day** (`Task due today`), and when **overdue** (`Overdue task reminder`) — both in the Notifications bell/page and as on-screen toast messages.
  - Notifications include a MongoDB TTL index (`expiresAt`) and immediate cleanup on fetch so expired reminders are automatically deleted when the day/time passes.
- **Strict Per-User Data Isolation**: Every user sees and manages only their own tasks, dashboard statistics, calendar items, and notifications.
- **Overview Dashboard & Analytics**: Hairline-divided KPI strip, Plan Horizons progress cards, Recharts weekly completion cadence chart, upcoming deadlines, and recent activity.
- **All Tasks & Calendar**: Searchable, filterable (plan, status, priority), sortable, and paginated task table, plus a monthly calendar view with per-day task scheduling.
- **Authentication & Security**: Registration, login, logout, forgot/reset password, change password, access JWT + `HttpOnly` refresh token rotation (`jti` + SHA-256/bcrypt verification), Zod validation, Helmet, strict CORS, rate limiting, and NoSQL operator sanitization.

---

## Technology Stack

### Frontend
- **React 18** + **Vite** (ES6+ JavaScript)
- **Tailwind CSS**
- **React Router DOM v6**
- **Axios** (with `withCredentials: true` and `401` refresh-token queue)
- **Context API** (`AuthContext`, `TaskContext`)
- **Lucide React** & **Recharts**

### Backend
- **Node.js** & **Express.js**
- **MongoDB** & **Mongoose** (including TTL indexes & aggregation pipelines)
- **JWT (`jsonwebtoken`)** & **bcrypt**
- **Zod**, **Helmet**, **CORS**, **express-rate-limit**, **cookie-parser**, **multer**, **nodemailer**

### Testing
- **Jest** & **Supertest**

---

## Folder Structure

```text
taks_management/
├── backend/
│   ├── src/
│   │   ├── config/          # db.js
│   │   ├── controllers/     # auth, dashboard, notification, project, task, user
│   │   ├── middleware/      # auth, error, rateLimit, sanitize, validate
│   │   ├── models/          # ActivityLog, Notification (TTL), Project, Task, User
│   │   ├── routes/          # auth, dashboard, notification, project, task, user
│   │   ├── services/        # auth, notification, project, task
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler, generateToken
│   │   ├── validators/      # auth, project, task Zod schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/               # auth, projects, security-and-endpoints, tasks-dashboard
│   ├── .env.example
│   ├── jest.config.js
│   └── package.json
├── src/
│   ├── components/
│   │   ├── common/          # Avatar, Badges, ConfirmDialog, Dropdown, Modal, Pagination, SearchInput, ToastContainer
│   │   ├── dashboard/       # TaskCompletionChart
│   │   ├── layout/          # DashboardLayout, Navbar, Sidebar
│   │   └── tasks/           # TaskFormModal, TaskTable
│   ├── context/             # AuthContext, TaskContext
│   ├── hooks/               # useAuth, useDebounce, useTasks
│   ├── pages/               # auth, calendar, dashboard, notifications, plans, settings, tasks
│   ├── routes/              # AppRoutes
│   ├── services/            # api.js, authService, dashboardService, notificationService, taskService, userService
│   ├── utils/               # constants.js, formatters.js, mockData.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── DEPLOYMENT.md
├── render.yaml
├── vercel.json
└── package.json
```

---

## Database Models Overview

| Model | Key Fields & Relationships | Indexes |
| --- | --- | --- |
| **User** | `name`, `email` (unique), `password` (`select: false`), `role`, `systemRole`, `status`, `bio`, `avatarUrl`, `refreshTokenHash`, `resetPasswordToken` | `email` |
| **Task** | `title`, `description`, `planType` (`daily\|weekly\|monthly\|yearly`), `status` (`todo\|in_progress\|completed`), `priority` (`low\|medium\|high\|urgent`), `dueDate`, `assignedTo`, `createdBy` | `planType`, `status`, `priority`, `dueDate`, `{ assignedTo, dueDate }`, text(`title`, `description`) |
| **Notification** | `recipient`, `actor`, `title`, `message`, `type`, `read`, `link`, `taskId`, `expiresAt` | `recipient`, `read`, `{ recipient, createdAt }`, TTL(`expiresAt`) |
| **Project** | `name`, `description`, `owner`, `members`, `status`, `dueDate` | `owner`, `members.user`, `createdAt` |
| **ActivityLog** | `user`, `action`, `entityType`, `entityId`, `metadata` | `user`, `{ entityType, entityId, createdAt }` |

---

## Local Installation & Setup

### 1. Install Dependencies

```bash
npm install
cd backend
npm install
cd ..
```

### 2. Configure Environment Variables

Create `backend/.env` from `backend/.env.example` and `.env` from `.env.example`:

**`backend/.env`**
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/taskflow
JWT_ACCESS_SECRET=replace_with_a_long_random_secret_string
JWT_REFRESH_SECRET=replace_with_a_different_long_random_secret_string
CLIENT_URL=http://localhost:5173
```

**`.env` (Frontend root)**
```env
VITE_API_URL=http://localhost:5000/api
VITE_USE_MOCK=false
```

### 3. Start Backend & Frontend Locally

```bash
# Terminal 1 (Backend)
cd backend
npm run dev

# Terminal 2 (Frontend)
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Testing

```bash
# Backend integration & security tests (Jest + Supertest)
cd backend
npm test

# Frontend production build check
npm run build
```

---

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full instructions on deploying **MongoDB Atlas**, **Render** ([render.yaml](./render.yaml)), and **Vercel** ([vercel.json](./vercel.json)).
