# CHECKLIST.md

## Phase 0 — Setup
- [ ] Frontend scaffolded (Vite + React + TS + Tailwind)
- [ ] Backend scaffolded (FastAPI + SQLAlchemy + SQLite)
- [ ] Confirmed Argovis returns real data for Indian Ocean bbox
- [ ] Confirmed ERDDAP returns real SST for Indian Ocean bbox

## Phase 1 — Ingestion
- [ ] `argo_observations` table populated with real rows
- [ ] `sst_grid` table populated with real rows
- [ ] Ingestion upserts (re-running doesn't duplicate rows)
- [ ] Scheduled re-fetch running (~15 min interval)

## Phase 2 — 3D ocean core
- [ ] Camera rotate / zoom / pan working
- [ ] Ocean surface renders with real SST as color/texture
- [ ] Variable selector present (SST functional)

## Phase 3 — Observations
- [ ] `/observations` returns real filtered rows
- [ ] Markers render in 3D scene at correct real lat/lon
- [ ] Clicking a marker shows real temperature/salinity/depth

## Phase 4 — Depth + time
- [ ] Depth slider changes which observations/SST are shown
- [ ] Time slider changes which observations/SST are shown
- [ ] Zustand store drives both without prop drilling

## Phase 5 — Comparison
- [ ] `/comparison` returns model value, observation value, difference
- [ ] ComparisonPanel displays all three clearly
- [ ] Values are real (not hardcoded placeholders)

## Phase 6 — P1 (only if above is solid)
- [ ] Currents visualized (sample data acceptable)
- [ ] Salinity and/or chlorophyll toggle
- [ ] Dashboard layout matches intended UI direction
- [ ] Legends and tooltips present

## Phase 7 — Reliability
- [ ] Killing network mid-session still serves last good DB data
- [ ] Fresh ingestion run right before demo window
- [ ] Full demo flow run 3x without errors

## Phase 8 — Deploy
- [ ] Frontend live on Vercel
- [ ] Backend live on Render/Railway
- [ ] Deployed frontend correctly points at deployed backend
- [ ] Deployed DB has real, current data (not empty)

## Phase 9 — Presentation
- [ ] No new features added, only critical fixes
- [ ] Demo script written (2–3 min flow)
- [ ] Architecture diagram ready
- [ ] Final run-through completed successfully