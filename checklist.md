# CHECKLIST.md

## Phase 0 — Setup
- [x] Frontend scaffolded (Vite + React + TS + Tailwind)
- [x] Backend scaffolded (FastAPI + SQLAlchemy + SQLite)
- [x] Confirmed Argovis returns real data for Indian Ocean bbox
- [x] Confirmed ERDDAP returns real SST for Indian Ocean bbox

## Phase 1 — Ingestion
- [x] `argo_observations` table populated with real rows (5,890 rows from 27 Indian Ocean profiles)
- [x] `sst_grid` table populated with real rows (3,618 ocean grid cells from NOAA OISST)
- [x] Ingestion upserts (re-running doesn't duplicate rows, verified via automated & manual tests)
- [x] Scheduled re-fetch running (~15 min interval via APScheduler)

## Phase 2 — 3D ocean core
- [x] Camera rotate / zoom / pan working (OrbitControls with smooth damping and bounded polar angles)
- [x] Ocean surface renders with real SST as color/texture (dynamic thermal colormap from 3,618 SQLite `sst_grid` rows)
- [x] Variable selector present (SST functional, other layers staged for P1)

## Phase 3 — Observations
- [x] `/observations` returns real filtered rows (SQLAlchemy query against `argo_observations` by bbox & depth)
- [x] Markers render in 3D scene at correct real lat/lon (interactive 3D Argo buoys with sonar pulse & hover tooltip)
- [x] Clicking a marker shows real temperature/salinity/depth (ObservationPanel with full vertical column inspector)

## Phase 4 — Depth + time
- [x] Depth slider changes which observations/SST are shown (dynamic depth slice query & 3D CTD sensor probe)
- [x] Time slider changes which observations/SST are shown (temporal scrubber & timeline query)
- [x] Zustand store drives both without prop drilling (reactive state bindings across 3D Scene and UI panels)

## Phase 5 — Comparison
- [x] `/comparison` returns model value, observation value, difference (nearest neighbor geospatial & depth discrepancy resolver)
- [x] ComparisonPanel displays all three clearly (side-by-side model vs in-situ cards with variance delta gauge and oceanographic analysis)
- [x] Values are real (cross-checked directly against raw SQLite `sst_grid` & `argo_observations` tables)

## Phase 6 — P1 (only if above is solid)
- [x] Currents visualized (animated 3D velocity vectors & OSCAR/HYCOM flow dynamics)
- [x] Salinity and/or chlorophyll toggle (multi-layer switcher with Haline and Algal bloom colormaps)
- [x] Dashboard layout matches intended UI direction (glassmorphism floating HUD, depth/time scrubbers, side-by-side comparison)
- [x] Legends and tooltips present (dynamic multi-variable ColorScaleLegend and cursor-tracking hover probe HUD)

## Phase 7 — Reliability
- [x] Killing network mid-session still serves last good DB data (verified via automated simulated network disconnection test)
- [x] Fresh ingestion run right before demo window (manually refreshed: 5,890 Argo rows & 3,618 NOAA SST grid cells)
- [x] Full demo flow run 3x without errors (automated end-to-end 3-iteration test suite passing 100%)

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