# SCORM POC — Phase 1: Pure SCORM (Phases 1–4)

Scope: Foundation, app structure, SCORM runtime/API, and POC A (full SCORM experience). POC B (Hybrid) is planned separately in [Phase-2.md](Phase-2.md).

**Reference**: [project-plan.md](project-plan.md), [.cursor/rules/standards.md](../rules/standards.md).

---

## Current state

- **Existing**: Next.js 16 (App Router), React 19, Tailwind v4, shadcn/radix. Root layout and default home page only. No database, no SCORM, no route groups.
- **Standards**: Server Actions + `useActionState`/`useOptimistic` for forms; Drizzle + Neon; minimal API routes (use only where client must call a URL, e.g. SCORM commit).

---

## Phase 1: Foundation (database, env, schema, seed)

**1.1 Dependencies**

- Add: `drizzle-orm`, `@neondatabase/serverless`, `scorm-again`, `@paralleldrive/cuid2`.
- Add dev: `drizzle-kit`.
- (TipTap and POC B deps come in Phase-2.)

**1.2 Environment and Drizzle**

- `.env`: `DATABASE_URL` for Neon.
- Add `drizzle.config.ts` (Neon driver).
- Add `src/db/index.ts`: Neon HTTP client + Drizzle instance (per standards).
- Add `src/db/schema.ts`: tables `users`, `courses`, `enrollments` as required for POC A. Include `lessons` and `lesson_components` in schema for later POC B, or add them in Phase-2—your choice.

**1.3 Database and seed**

- Run `drizzle-kit push` (or generate + push) to create tables.
- Add `scripts/seed.ts`: one demo user, 1–2 courses pointing at SCORM packages under `public/scorm-packages/`. Use `tsx` or `ts-node` to run.

**1.4 SCORM assets**

- Create `public/scorm-packages/`. Document: user downloads e.g. RuntimeBasicCalls SCORM 1.2 from scorm.com, unzips into a subfolder (e.g. `golf-course-12/`). Seed data will reference `packagePath` and `entryPoint` to match that structure.

---

## Phase 2: App structure and home page

**2.1 Route group and layout (Pure SCORM only)**

- `src/app/(pure-scorm)/layout.tsx`: Full-screen player layout — minimal chrome, header area for title/status/exit, main fills viewport (`min-h-dvh`).
- (Hybrid route group and layout are added in Phase-2 doc.)

**2.2 Home page**

- Replace `src/app/page.tsx`: project title, short description, two cards — “Pure SCORM” → `/pure-scorm`, “Hybrid” → `/hybrid` — with brief copy per POC. Style with Tailwind (gap, no space-x/space-y). Hybrid link can point to a placeholder or “Coming soon” until Phase-2.

---

## Phase 3: SCORM runtime and API

**3.1 ScormProvider (React context)**

- Add `src/lib/scorm/ScormProvider.tsx` (client component):
  - Props: course version (`"1.2"` | `"2004"`), `courseId`, initial CMI (from enrollment).
  - On mount: create `Scorm12API` or `Scorm2004API` from scorm-again, attach to `window.API` or `window.API_1484_11`, load initial CMI.
  - Configure `autocommit`, `autocommitSeconds`, `lmsCommitUrl` → `/api/scorm/[courseId]`.
  - On commit: ensure POST sends CMI to that API. Listen for LMSInitialize/LMSCommit/LMSFinish if needed for UI.
  - On unmount: cleanup (LMSFinish if appropriate, detach from window).

**3.2 ScormPlayer**

- Add `src/components/ScormPlayer.tsx`: accepts `packagePath`, `entryPoint`; builds URL `${packagePath}/${entryPoint}` (e.g. from `public/` or same-origin path). Renders iframe, loading state. No SCORM logic here — parent wraps in ScormProvider.

**3.3 API route (required for SCORM)**

- Add `src/app/api/scorm/[courseId]/route.ts`:
  - **GET**: Resolve current user (session/demo user), load enrollment for `userId` + `courseId`, return CMI JSON or 404.
  - **POST**: Body = CMI payload from scorm-again. Parse status, score, timeSpent, suspend_data, etc. (1.2 vs 2004 per project plan). Upsert enrollment (userId, courseId, cmiData, status, score, timeSpent, lastAccessed, completedAt). Return 200/4xx.

User identity: use a single demo user from seed for POC (e.g. fixed userId in session or cookie). Document that production would plug in real auth.

---

## Phase 4: POC A — Pure SCORM

**4.1 Course list**

- `src/app/(pure-scorm)/pure-scorm/page.tsx`: Server component. Fetch courses from DB; for each, fetch enrollment for demo user. List courses with enrollment status; link to `/pure-scorm/player/[courseId]`.

**4.2 Player page**

- `src/app/(pure-scorm)/pure-scorm/player/[courseId]/page.tsx`: Server component. Load course by `courseId` (404 if missing). Load enrollment. Render header (title, status, exit to course list). Wrap ScormPlayer in ScormProvider with `courseId`, version, initial CMI. Player area fills remaining height.

---

## Data flow (high level)

```mermaid
sequenceDiagram
  participant User
  participant PlayerPage
  participant ScormProvider
  participant Iframe
  participant API
  participant DB

  User->>PlayerPage: Open player
  PlayerPage->>DB: Get course + enrollment
  PlayerPage->>ScormProvider: courseId, version, initial CMI
  ScormProvider->>API: GET /api/scorm/[courseId]
  API->>DB: Enrollment CMI
  ScormProvider->>window: Attach API (1.2 or 2004)
  ScormProvider->>Iframe: Load packagePath/entryPoint
  Iframe->>window: LMSInitialize, SetValue, Commit
  ScormProvider->>API: POST CMI on commit
  API->>DB: Upsert enrollment
```

---

## File summary (Phase 1–4)

| Area  | Files |
| ----- | ----- |
| DB    | `drizzle.config.ts`, `src/db/index.ts`, `src/db/schema.ts`, `scripts/seed.ts` |
| App   | `src/app/page.tsx`, `src/app/(pure-scorm)/layout.tsx` |
| SCORM | `src/lib/scorm/ScormProvider.tsx`, `src/components/ScormPlayer.tsx`, `src/app/api/scorm/[courseId]/route.ts` |
| POC A | `src/app/(pure-scorm)/pure-scorm/page.tsx`, `.../player/[courseId]/page.tsx` |

---

## Order of implementation

1. Phase 1 (foundation) so that courses and enrollments exist.
2. Phase 2 (structure + home) so navigation exists.
3. Phase 3 (ScormProvider, ScormPlayer, API) so one SCORM package can be loaded and committed.
4. Phase 4 (POC A) to validate full SCORM flow.

**Success criteria (POC A)**  
- SCORM content loads and plays in iframe.  
- SCORM API is found by content (no console errors).  
- Progress saves to database on commit.  
- Closing and reopening resumes from last position.  
- Completion status and score are captured.
