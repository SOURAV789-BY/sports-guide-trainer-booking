# Sports Guide & Trainer Booking Management System

This workspace starts the project as a practical MVP using a React frontend and a Node.js/Express backend. It covers the core flow first: discover trainers, view availability, and place bookings.

## Stack

- Frontend: React, Vite, Bootstrap 5
- Backend: Node.js, Express
- Data: MongoDB for local development with automatic starter seeding

## Project structure

- `client/` React application
- `server/` Express API

## Run locally

1. Install root dependencies:

```bash
npm install
```

2. Install frontend dependencies:

```bash
npm --prefix client install
```

3. Install backend dependencies:

```bash
npm --prefix server install
```

4. Create a server env file from the example and keep your local MongoDB running:

```bash
copy server\.env.example server\.env
```

5. Start both apps:

```bash
npm run dev
```

Frontend runs on `http://localhost:5173` and backend runs on `http://localhost:5000`.

## MongoDB

The backend now connects to your local MongoDB by default using:

```bash
mongodb://127.0.0.1:27017/sports-guide-hub
```

Change `MONGODB_URI` in `server/.env` if your local database uses a different host, port, or database name.

## Current features

- Landing page for the platform
- Trainer discovery with sport and location filters
- Booking form connected to the backend
- Booking history list
- Sample API endpoints for trainers and bookings
- Mongo-backed trainers and bookings with automatic seed data on first run

## Suggested next steps

1. Connect the backend to MongoDB or MySQL.
2. Add authentication for users and trainers.
3. Add trainer dashboards and schedule management.
4. Add payments, ratings, and feedback.
