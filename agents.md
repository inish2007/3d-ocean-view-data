# AGENTS.md

## Purpose
Rules for any AI coding agent (Claude Code, Codex, etc.) working in this repo.
Read this before touching any code. Read CONTEXT.md next.

## Locked-in Tech Stack — do not substitute
Frontend: React + Vite + TypeScript, Three.js + React Three Fiber + Drei,
Zustand (global state), Tailwind CSS, Recharts (optional, P1 only).

Backend: FastAPI, SQLAlchemy ORM, SQLite (`ocean_data.db`), httpx (external
calls), pandas (reshaping API responses).

Data sources: Argovis API (Argo float observations), NOAA ERDDAP griddap
(satellite SST, standing in for the "model" comparison layer).

Explicitly NOT used: PostgreSQL, Docker, Kubernetes, auth systems,
microservices. Do not introduce these even if they seem cleaner — they add
demo-day risk with no payoff at this scale.

## Non-negotiable rules
1. No new database engine. SQLite via SQLAlchemy only.
2. No new frontend state library. Zustand only.
3. Every external API call (Argovis, ERDDAP) must go through an `ingest/`
   function that writes to SQLite — routes never call the external API
   directly at request time.
4. Every ingest function must upsert, never drop-and-replace, existing rows.
5. If an ingest call fails, the route must still serve the last good rows
   already in the DB. Never let a route 500 because an external API is down.
6. Don't build P1/P2 features before all P0 features work end-to-end once.
7. Don't add auth, Docker, or cloud infra — out of scope, see CONTEXT.md.

## Workflow order
1. Inspect repo state before changing anything — don't assume a phase from
   PLAN.md is done just because it's checked in CHECKLIST.md; verify.
2. Follow phase order in PLAN.md. Don't skip ahead to polish while a P0
   feature is broken.
3. After finishing a phase, update CHECKLIST.md (check items) and, if a
   real decision changed, update CONTEXT.md § Current Status.
4. Test the feature you just built before moving to the next phase — at
   minimum, confirm the API route returns real rows and the UI reflects it.

## Code conventions
- Frontend: functional components, hooks, TypeScript types in `types/ocean.ts`
  shared across components — don't inline duplicate shapes.
- Backend: one router file per resource (`ocean.py`, `observations.py`,
  `comparison.py`), one ingest file per external source, models in `models.py`.
- Keep ingest functions pure-ish: fetch → transform → upsert. No UI logic,
  no route logic, inside an ingest function.

## When stuck or ambiguous
Prefer the option that keeps the demo working over the option that's more
"correct" architecturally. This is a 24-hour build — a slightly rough but
reliable feature beats an elegant one that risks failing live.