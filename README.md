# Caption Studio (Turborepo)

Adobe Express–style automatic video captioning and customization studio running 100% locally on your data drive.

## Monorepo Structure

- `apps/web` — React + Vite + TypeScript + Tailwind CSS studio UI (live 60fps word-synced caption preview, 12 presets, filmstrip timeline with trim handles, and full customization panel)
- `apps/api` — Python FastAPI + `faster-whisper` (CPU `int8`) + Pillow + FFmpeg backend (model weights, `.venv`, fonts, uploads, and exports stay inside `apps/api/` on the data drive)
- `packages/caption-types` — Shared TypeScript types and the 12 Adobe-style caption presets

## Run Both Apps Together

From the repository root:

```bash
npm run dev
```

- Frontend Studio: http://localhost:5173
- Backend API: http://localhost:8000

## Build & Typecheck

```bash
npm run typecheck
npm run build
```

