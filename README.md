# AAKSHA — AI Personal Photography Coach

AAKSHA is a full-stack AI-assisted photography studio, pose coach, optical analyzer, and photo enhancer built with React, TypeScript, Tailwind CSS, Three.js (`@react-three/fiber`), Framer Motion, Vite, and Express.

## Key Features

- **3D Interactive Optical Showcase (`/`)**: Lazy-loaded WebGL camera rig with interactive cursor tilt and viewport-aware idle pausing.
- **Camera Studio (`/studio`)**:
  - Live WebRTC viewfinder with camera lens switching, retake workflow, and `OverconstrainedError` fallback.
  - **Mobile-style tap-to-focus & vertical Sun brightness slider** (`-1.4 EV` to `+1.4 EV`) with swipe-to-adjust and hardware `applyConstraints` sync when supported.
  - **Auto, Pro Mode (ISO, Shutter, WB Kelvin, Saturation), and Night Mode** (multi-frame computational stacking & low-light shadow lift).
  - Real-time optical movement detection (`CameraMotionDetector`), steady auto-capture, Rule-of-Thirds / Phi / Crosshair grids, and **AI Framing & Placement Overlays**.
- **AI Photo Enhancer & Color Studio (`/editor`)**:
  - 5 curated Enhancer presets (**AI Auto Enhance**, **Heritage Editorial**, **Portrait Clarity**, **Low-Light Rescue**, **HD Detail 2×**) integrated via `src/utils/photoFilters.ts` and `src/utils/colorGrading.ts`.
  - Manual **HD Detail Sharpen**, **Noise Reduction**, **HDR Dynamic Range**, **2× Upscale Export**, color grading presets, split before/after wipe, and JPEG export.
- **Requirement-Based AI Guidance (`/studio` & `/dashboard`)**: Generates tailored Camera Angle, Subject Placement, Framing, and Exposure blueprints from subject, lighting, mood, framing scale, and custom prompts.
- **21-Pose Suggestion Library (`/dashboard` & `/studio`)**: Searchable, categorized pose examples across Solo, Couple, Girls, Boys, Sitting, Standing, Aesthetic, and Natural with lightbox navigation and Studio cue sync.
- **Analysis Lab (`/analysis`)**: 32-bin luminance histogram, edge saliency focal mapping, key-light direction vector, horizon tilt gauge, and AI coaching recommendations.
- **Passwordless OTP Sign In (`/signin`)**: Server-verified 6-digit Email and Phone OTP with HMAC-SHA256 challenge hashes, 5-minute TTL, 30-second resend cooldown, 5-attempt lockout, signed session tokens, and optional Resend/Twilio delivery.
- **Floating AI Assistant Chatbot**: Context-aware photography coach and app troubleshooter backed by `/api/chat` and a deterministic troubleshooting engine.

## Quick Start

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173/`.

## Scripts

- `npm run dev` — Start Vite dev server with integrated `/api/*` middleware.
- `npm run build` — Run TypeScript project build (`tsc -b`) and Vite production bundle (`dist/`).
- `npm start` — Serve production `dist/` and `/api/*` via Express 5 (`server/index.js`).
- `npm test` — Compile test modules and run the automated `node --test` suite (`tests/*.test.mjs`).

## Environment Variables (`.env`)

All secrets remain strictly server-side:

- `GEMINI_API_KEY` *(optional)* — Enables cloud Gemini Vision, AI Guidance, and AI Chat; falls back cleanly to local optical telemetry when omitted.
- `GEMINI_MODEL` — Defaults to `gemini-2.5-flash`.
- `OTP_SECRET` *(optional)* — HMAC signing secret for OTP challenges and session tokens.
- `RESEND_API_KEY` / `RESEND_FROM_EMAIL` *(optional)* — Live email OTP delivery.
- `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM_NUMBER` *(optional)* — Live SMS OTP delivery.

## Automated Tests

Tests live in `tests/`:

- `tests/otpAuthHandler.test.mjs` — OTP validation, cooldown, attempt lockout, verification, replay protection, and signed session tokens.
- `tests/aiHandlers.test.mjs` — Server AI handler status and fallback behavior.
- `tests/photographyServices.test.mjs` — Guidance planner, optical scoring, AI Photo Enhancer presets, troubleshooting chatbot, and coaching helpers.
- `tests/assetsAndData.test.mjs` — Pose library uniqueness and disk asset verification (`21` poses + `4` samples).
