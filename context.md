# CONTEXT.md — SIH 2026 Interactive 3D Ocean Platform

## 1. Product
A web-based interactive 3D ocean exploration platform (Problem Statement
26067) that lets a user explore ocean conditions by location, depth, and
time, and compare a model-layer value against a real observation at the
same point.

## 2. Why this differs from ODV / webODV / Panoply
Those tools do powerful scientific analysis but are 2D-first, single-source,
and not built for immersive spatial/depth exploration. This platform is not
a replacement — it's a browser-based, unified interaction layer with
model-vs-observation comparison as the central workflow. Don't claim those
tools lack 3D or comparison capability; the differentiator is UX and
integration, not capability.

## 3. Data — this is REAL data, not synthetic
| Layer | Source | Role |
|---|---|---|
| Observations | Argovis API (`argovis-api.colorado.edu`) | Real Argo float profiles: lat, lon, depth, temperature, salinity |
| "Model" layer | NOAA ERDDAP griddap (satellite SST) | Real gridded SST, standing in for model prediction at that point |
| Currents / chlorophyll | Sample data | Not sourced live for MVP — P1, use static data unless time allows |

Honest framing for judges: the "model" layer is a real satellite SST
product, not an actual numerical ocean model. This is a stated
simplification, not a claim to hide.

## 4. Storage
SQLite (`ocean_data.db`) via SQLAlchemy. Two core tables:
`argo_observations`, `sst_grid`. Ingestion jobs upsert into these on a
timer (~15 min) and once manually before the demo. No Postgres, no Docker.

## 5. Fallback strategy (critical for demo reliability)
If Argovis or ERDDAP is unreachable at request time, routes serve the most
recent rows already in SQLite — never a live call blocking the response,
never an empty result because of a network blip.

## 6. Stack
Frontend: React, Vite, TypeScript, Three.js, React Three Fiber, Drei,
Zustand, Tailwind, Recharts (optional).
Backend: FastAPI, SQLAlchemy, SQLite, httpx, pandas.
Deployment: Frontend → Vercel. Backend → Render/Railway. No Docker/K8s.

## 7. P0 — must work for the demo
1. Interactive 3D ocean (rotate/zoom/pan)
2. SST visualization on ocean surface
3. Depth slider
4. Time slider
5. Argo observation markers (real, from DB)
6. Observation info panel
7. Model-vs-observation comparison + difference calc

## 8. P1 — after P0 is stable
Salinity/chlorophyll visualization, animated currents, unified dashboard
polish, interactive location selection, better legends/tooltips.

## 9. P2 / P3 — do not build during the 24 hours
Anomaly detection, MAE/RMSE/bias metrics, AI-generated insights, real-time
production ingestion, auth, cloud infra, Kubernetes.

## 10. Demo flow (2–3 min)
Open platform → see 3D Indian Ocean → select SST → rotate/zoom → change
depth → change time → click an Argo marker → see real observation → see
model (SST) value at that point → see difference → explain value.

## 11. Current status
Phases 0, 1, 2, 3, 4, 5, 6, and 7 are complete and verified. Reliability and offline cache preservation are verified, fresh ingestion refresh completed, and the full 3x end-to-end demo flow suite runs with zero errors.