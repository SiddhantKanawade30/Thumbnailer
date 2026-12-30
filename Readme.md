# Thumbnailer

An AI-powered YouTube thumbnail creator built with **Cloudflare Workers AI** (text-to-image & image-to-image generation) and **ImageKit** (image storage and CDN transformations). Upload a reference headshot, enter an image prompt, and generate 1–3 studio-grade thumbnails across selectable visual styles and aspect ratios.

> This is my first application built using **FastAPI**.
> Built for learning purposes.

<img width="1782" height="903" alt="image" src="https://github.com/user-attachments/assets/5193c8aa-93fb-4482-8f71-d12b631a541a" />

---

## Overview

### Backend (`/backend`)

Built with **FastAPI**, **SQLModel** (SQLite), **Cloudflare Workers AI**, and **ImageKit**:

- **AI Provider — Cloudflare Workers AI (`services/cloudflare_service.py`, `services/generator.py`)**:
  - **Prompt Reasoning**: Uses `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (with `@cf/qwen/qwen3.8-27b` fallback) as an art director to plan headline text, domain logos/props, and spatial layout from a short user prompt.
  - **Text-to-Image & Image-to-Image Generation**: Uses `@cf/black-forest-labs/flux-2-klein-4b` combining the reasoned text prompt with the resized reference headshot (`image-to-image`) to generate 1–3 thumbnails per run across 5 selectable styles (`bold_dramatic`, `clean_minimal`, `vibrant_energetic`, `tech_futuristic`, `warm_storytelling`).
   
- **Image Storage & CDN — ImageKit (`services/imagekit_service.py`)**: Uploads both user-submitted reference headshots and AI-generated thumbnails directly to **ImageKit**, and generates transformed URLs for YouTube (`1280×720`), Shorts (`1080×1920`), and Square (`1080×1080`) formats.
  
- **API & Streaming (`main.py`, `routes.py`)**: Endpoints for headshot upload (`POST /api/upload-headshot`), job creation (`POST /api/jobs`), job lookup (`GET /api/jobs/{job_id}`), and real-time Server-Sent Events (`GET /api/jobs/{job_id}/stream`).
- **Persistence (`models.py`, `database.py`, `config.py`)**: Stores `Job` and `Thumbnail` records in SQLite (`thumbnailbuilder.db`).

### Frontend (`/frontend`)

Built with **Next.js** (App Router), **TypeScript**, **Tailwind CSS**, and **Lucide React**:

- **Single-Screen Studio (`components/studio/`, `app/page.tsx`)**: Direct workspace for headshot upload, image prompt input, 1–3 output count selection, style picking, and live thumbnail preview/download.
- **Live Updates & API Client (`hooks/useThumbnailGenerator.ts`, `lib/api/`)**: Combines `EventSource` SSE streaming with automatic status polling.
- **Hidden Backend Proxy (`next.config.ts`)**: Rewrites `/api/:path*` server-side to `BACKEND_URL` so the backend address is never exposed to the browser bundle.

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 20+
- Cloudflare Workers AI credentials (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`)
- ImageKit credentials (`IMAGE_KIT_PRIVATE_KEY`, `IMAGE_KIT_PUBLIC_KEY`, `IMAGE_KIT_URL_ENDPOINT`)

### 1. Start the Backend

```powershell
cd backend
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create `backend/.env` with your Cloudflare and ImageKit keys:

```env
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_API_TOKEN=your_api_token
IMAGE_KIT_PRIVATE_KEY=your_private_key
IMAGE_KIT_PUBLIC_KEY=your_public_key
IMAGE_KIT_URL_ENDPOINT=https://ik.imagekit.io/your_id
```

Run the FastAPI server:

```powershell
uvicorn main:app --reload
```

The backend runs on `http://127.0.0.1:8000`.

### 2. Start the Frontend

```powershell
cd frontend
npm install
```

Create `frontend/.env.local` (see `frontend/.env.example`):

```env
BACKEND_URL=http://127.0.0.1:8000
```

Run the Next.js development server:

```powershell
npm run dev
```

Open `http://localhost:3000` in your browser.
