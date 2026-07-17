# Driver Drowsiness Detector

## Overview

Driver Drowsiness Detector is a full-stack MVP for monitoring driver fatigue in real time using a webcam and on-device computer vision. The app runs face analysis directly in the browser with face-api.js, detects sustained eye closure and yawning, and escalates to an audible and visual alert when the driver appears drowsy. Each session and event is logged to a backend API so the dashboard can show historical trends and alerts.

## Problem statement

Drowsy driving is a serious safety risk because fatigue slows response time, reduces awareness, and can lead to collisions. This project demonstrates a practical, low-cost prevention system that can run on a laptop or desktop webcam without specialist hardware.

## Architecture

- The frontend captures the webcam feed and runs face detection locally in the browser.
- The browser computes Eye Aspect Ratio (EAR) and Mouth Aspect Ratio (MAR) from 68 facial landmarks.
- A simple state machine transitions from Awake to Drowsy Warning to Alert only after sustained low EAR values.
- Events are posted to the Express backend for persistence and later analysis.
- The backend uses a repository pattern, so it can persist to MongoDB when configured or gracefully fall back to a JSON file store for offline local use.

```text
Browser (React + face-api.js) -> local detection -> event logs -> Express API -> JSON file / MongoDB
```

## Tech stack

- Frontend: React, TypeScript, Vite, Tailwind CSS, shadcn-style UI, react-router-dom, recharts
- Detection: face-api.js with Tiny Face Detector + 68-point landmarks + expression model
- Backend: Node.js, Express, TypeScript, Mongoose
- Persistence: MongoDB when configured, otherwise JSON file storage

## Project structure

```text
frontend/          # Vite React application
backend/           # Express + TypeScript API
README.md          # Project documentation
package.json       # Root scripts for running the monorepo
```

## Setup and run

### 1. Install dependencies

```bash
npm install --prefix frontend
npm install --prefix backend
npm install
```

### 2. Configure the backend environment (optional)

Copy the example environment file and adjust it if needed:

```bash
cp backend/.env.example backend/.env
```

The server will work without a MongoDB URI. If it is missing, it will automatically fall back to the local JSON file store.

### 3. Run in development mode

```bash
npm run dev
```

This starts:
- the frontend at http://localhost:5173
- the backend at http://localhost:4000

### 4. Build for production

```bash
npm run build
```

## Environment variables

- PORT: HTTP port for the backend (default: 4000)
- MONGODB_URI: Optional MongoDB connection string
- CLIENT_ORIGIN: Allowed CORS origin for the frontend (default: http://localhost:5173)

## Known limitations and future improvements

- Detection accuracy depends on webcam quality, lighting, and face visibility.
- The current implementation focuses on an MVP and uses a simple EAR/MAR-based logic state machine rather than a fully trained custom model.
- Future work could include head-nod tracking, improved false-alarm tuning, user profiles, and real-time alert escalation to SMS/email.
