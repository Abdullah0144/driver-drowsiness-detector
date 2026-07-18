# DriveAlert frontend

Vite + React 19 + TypeScript client for the Driver Drowsiness Detector. Runs on-device face
detection with [face-api.js](https://github.com/vladmandic/face-api), renders the live monitor,
and reports session history from the backend API.

See the [root README](../README.md) for full project setup, architecture, and environment
variable documentation.

## Scripts

- `npm run dev` — start the Vite dev server (http://localhost:5173)
- `npm run build` — type-check and build for production
- `npm run preview` — preview the production build locally
- `npm run lint` — run Oxlint

## Structure

```text
src/
  components/   Shared UI (Navbar, StatusBadge, shadcn-style primitives in ui/)
  hooks/        useDrowsinessDetection — camera + face-api detection loop
  lib/          API client, alarm synthesis, EAR/MAR math, formatting, cn() helper
  pages/        Landing, Monitor, Dashboard route components
  types/        Shared TypeScript types for sessions/events
```
