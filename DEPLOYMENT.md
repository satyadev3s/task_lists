# TaskFlow Production Deployment Guide (MongoDB Atlas + Render + Vercel)

This guide walks through deploying the **TaskFlow** MERN application using:
- **MongoDB Atlas** (Database)
- **Render** (Node.js + Express Backend)
- **Vercel** (React + Vite Frontend)

---

## 1. MongoDB Atlas Setup

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and create a **Free (M0)** or dedicated cluster.
2. Under **Database Access**, create a database user with a strong password and **Read and write to any database** permissions.
3. Under **Network Access**, allow Render's outbound IPs (`0.0.0.0/0` for dynamic Render IPs).
4. Copy the driver connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster-host>/taskflow?retryWrites=true&w=majority
   ```

---

## 2. Backend Deployment on Render

1. Push the repository to GitHub/GitLab.
2. In Render, create a **Web Service** (or import `render.yaml`):
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
3. Configure Environment Variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-mongodb-atlas-uri>`
   - `JWT_ACCESS_SECRET=<random-64-char-secret>`
   - `JWT_REFRESH_SECRET=<different-random-64-char-secret>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
4. Verify `GET https://<your-render-service>.onrender.com/api/health` returns `200 OK`.

---

## 3. Frontend Deployment on Vercel

1. Import the repository in Vercel with **Framework Preset**: `Vite` and **Root Directory**: `./`.
2. Set Environment Variables:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
   - `VITE_USE_MOCK=false`
3. Deploy. `vercel.json` handles SPA route rewrites for `/dashboard`, `/plans/daily`, `/plans/weekly`, `/plans/monthly`, `/plans/yearly`, `/tasks`, `/calendar`, `/notifications`, and `/settings`.
4. Ensure `CLIENT_URL` on Render matches your exact Vercel URL so CORS and `HttpOnly; Secure; SameSite=None` refresh cookies work across origins.
