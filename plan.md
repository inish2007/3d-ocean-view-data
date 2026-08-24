# PLAN.md — 24-Hour Build Plan

## Phase 0 (0–1h) — Setup
- Init frontend: Vite + React + TS + Tailwind
- Init backend: FastAPI + SQLAlchemy + SQLite, empty tables created
- Confirm Argovis and ERDDAP endpoints return data for the Indian Ocean
  bounding box with a throwaway script — do this FIRST, before building UI
  around data you haven't confirmed you can fetch

## Phase 1 (1–3h) — Real data ingestion
- `argovis_ingest.py`: fetch Argo profiles in bbox, upsert into
  `argo_observations`
- `erddap_ingest.py`: fetch SST grid in bbox, upsert into `sst_grid`
- Run both manually, confirm real rows land in `ocean_data.db`
- Wire a basic scheduler (APScheduler or loop) to re-run every ~15 min

## Phase 2 (3–7h) — 3D ocean core
- OceanScene: camera, rotate, zoom, pan, Indian Ocean bounds
- OceanSurface: SST texture driven by `sst_grid` rows from the API
- VariableSelector (SST only for now)

## Phase 3 (7–10h) — Observations
- `/observations` route: real SQL query, filtered by bbox + depth
- ObservationMarkers in 3D scene, from real DB rows
- ObservationPanel: click marker → show real Argo values

## Phase 4 (10–13h) — Depth + time
- DepthControl, TimeControl wired to Zustand store
- Store changes trigger re-query of `/observations` and `/ocean/sst`
  with new depth/time filters

## Phase 5 (13–16h) — Comparison
- `/comparison` route: nearest SST grid point vs nearest Argo observation,
  compute difference
- ComparisonPanel UI: model value, observation value, delta

## Phase 6 (16–18h) — P1 polish (only if P0 fully works)
- Currents (sample data ok), salinity/chlorophyll, dashboard layout pass,
  legends, tooltips, loading states

## Phase 7 (18–21h) — Reliability pass
- Verify fallback path: kill network, confirm routes still serve last
  good DB rows
- Re-run ingestion manually to refresh with current real data
- Test full demo flow end-to-end 3 times

## Phase 8 (21–23h) — Deploy
- Frontend → Vercel, Backend → Render/Railway
- Confirm deployed frontend hits deployed backend, not localhost
- Re-run ingestion against the deployed DB

## Phase 9 (23–24h) — Presentation
- Fix critical bugs only, no new features
- Prepare demo script, screenshots, architecture diagram
- One final full run-through of the demo flow