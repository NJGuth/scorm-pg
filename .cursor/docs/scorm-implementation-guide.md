# SCORM Implementation Guide

A self-contained handoff doc for re-implementing the Pure SCORM runtime, commit endpoint, and data model on your own stack.

---

## 1. Summary

This guide describes how to host and play SCORM 1.2 and SCORM 2004 packages, and how to track learner progress in your own database — without a third-party LMS. It is written as a **stack-agnostic contract**: the frontend pieces assume a JavaScript runtime (and we use a Next.js + React reference implementation), but the backend is described as endpoint shapes, parsing rules, and a data model so you can implement it on whatever AWS stack you prefer.

Everything in this doc is sourced from a working proof-of-concept that loads, plays, commits, resumes, and completes real SCORM packages from scorm.com. See Section 10 for a file map and Section 9 for what was deliberately not in scope.

---

## 2. Architecture overview

A SCORM package is a static bundle of HTML/JS/assets that, at runtime, looks for a JavaScript object on `window.parent` named `API` (SCORM 1.2) or `API_1484_11` (SCORM 2004) and calls methods on it like `LMSInitialize`, `LMSSetValue`, `LMSCommit`, `LMSFinish`. It does not care who provides that object — it only cares that it exists, on the parent window, before the package's own scripts run.

The integration is therefore: serve the package in an iframe, attach a SCORM API implementation to `window` on the host page **before** the iframe loads, and let the API forward CMI (course management information — status, score, time, bookmark, suspend data) to your backend on commit. We use the `scorm-again` library to provide the API implementation; you can use any equivalent.

Your backend persists CMI per `(user, course)` so that a learner can close the tab and resume later.

```mermaid
sequenceDiagram
  actor User
  participant HostApp
  participant ScormRuntime
  participant Iframe
  participant CommitEndpoint
  participant Storage

  User->>HostApp: Open player page
  HostApp->>CommitEndpoint: GET /api/scorm/{courseId}
  CommitEndpoint->>Storage: Load enrollment for (user, course)
  Storage-->>CommitEndpoint: cmiData (or empty)
  CommitEndpoint-->>HostApp: { cmiData }
  HostApp->>ScormRuntime: Attach API to window, loadFromJSON(cmiData)
  HostApp->>Iframe: Load packagePath/entryPoint
  Iframe->>ScormRuntime: LMSInitialize, LMSSetValue, LMSCommit
  ScormRuntime->>CommitEndpoint: POST /api/scorm/{courseId} { runtimeData: { cmi } }
  CommitEndpoint->>Storage: Upsert enrollment by (userId, courseId)
  User->>HostApp: Close tab
  HostApp->>ScormRuntime: Detach API from window
```

---

## 3. The contract

This is the load-bearing section. Everything else in the doc supports it.

### 3.1 Storage contract

SCORM packages are unzipped folders served as static files. Two non-negotiables apply to wherever you serve them from:

1. **Same-origin.** The iframe URL must be on the same origin as the host page. The SCO (SCORM content) reaches the API via `window.parent.API` / `window.parent.API_1484_11`, which the browser blocks across origins. The most common production failure mode is moving content to a different-origin CDN and discovering the SCO can no longer see the API. If you must use a CDN, put it behind a same-origin reverse proxy on your app domain.
2. **Private but authorized.** Packages may contain PII or licensed content. The URL must require the same auth as the host page, but with no extra steps the SCO is aware of — from the SCO's perspective it's just an iframe load. Cookie-based session auth covers this naturally. Bearer-token auth needs a server-side proxy that converts the cookie to a token.

Three implementation patterns, listed without endorsement:

- **(a) Static folder under your web app.** What the POC does — packages live in `public/scorm-packages/<slug>/` and are served by Next.js. Fine for a POC, **not for production** (publicly readable).
- **(b) Authenticated proxy route.** Your backend reads the package files from private storage (S3, EFS, etc.) and streams them through an authenticated route under your app's origin (e.g. `/scorm-content/{courseId}/...`).
- **(c) Signed cookies/URLs scoped to a per-session path.** Issue a short-lived signed cookie when the player page loads; CloudFront or equivalent validates it on each asset request. Iframe URL stays same-origin via your app domain.

The course row stores two fields that, joined, form the iframe URL:

- `package_path` — base path to the unzipped package on your origin (e.g. `/scorm-content/course-abc`).
- `entry_point` — the launch resource path **inside** the package, taken from the package's `imsmanifest.xml`. Common values: `shared/launchpage.html`, `scormdriver/indexAPI.html`, `index_lms.html`. The POC trusts seeded values; manifest parsing is out of scope (see Section 9).

The iframe `src` is `${package_path}/${entry_point}`.

### 3.2 Frontend contract

Six invariants the frontend must satisfy. They apply regardless of UI framework (React, Vue, Svelte, Angular, vanilla JS — all can implement the same lifecycle: mount → attach → load CMI → render iframe → commit → finish → detach).

1. **One API, not both.** Attach `Scorm12API` to `window.API` for SCORM 1.2 courses, **or** `Scorm2004API` to `window.API_1484_11` for SCORM 2004 courses, based on `course.scorm_version`. Never attach both for the same course.
2. **Attach before iframe load.** The SCO looks for the API on its first script execution; if it's not there, it gives up. Render the iframe only after the API is attached. Our reference gates the iframe behind a `ready` flag — see [src/lib/scorm/ScormProvider.tsx](../../src/lib/scorm/ScormProvider.tsx) line 95.
3. **Settings shape.** `{ autocommit: true, autocommitSeconds: 30, lmsCommitUrl, dataCommitFormat: "json" }`. `autocommit` debounces commits so you don't POST on every `SetValue`. `lmsCommitUrl` is your backend POST endpoint (see Section 3.3). See [src/lib/scorm/ScormProvider.tsx](../../src/lib/scorm/ScormProvider.tsx) lines 51–56.
4. **Resume via `loadFromJSON`.** If the GET returned saved CMI, call `apiInstance.loadFromJSON(initialCmi)` *before* the iframe mounts. The SCO sees its previous state and continues from the saved bookmark.
5. **Detach on unmount.** Set `window.API = undefined` (or `window.API_1484_11 = undefined`) when leaving the player. Optionally call `LMSFinish` first. Without detach, navigating to another course can leak a stale API reference.
6. **Same-origin iframe URL.** `src = ${package_path}/${entry_point}` and same-origin per Section 3.1.

#### Canonical reference

The full lifecycle in 50 lines of TypeScript:

```typescript
// from src/lib/scorm/ScormProvider.tsx (lines 45–91)
useEffect(() => {
  const lmsCommitUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/scorm/${courseId}`
      : "";

  const settings = {
    autocommit: true,
    autocommitSeconds: 30,
    lmsCommitUrl,
    dataCommitFormat: "json" as const,
  };

  if (scormVersion === "1.2") {
    const apiInstance = new Scorm12API(settings);
    if (initialCmi && Object.keys(initialCmi).length > 0) {
      apiInstance.loadFromJSON(initialCmi as Record<string, string>);
    }
    window.API = apiInstance;
    apiRef.current = apiInstance;
    setApi(apiInstance);
  } else {
    const apiInstance = new Scorm2004API(settings);
    if (initialCmi && Object.keys(initialCmi).length > 0) {
      apiInstance.loadFromJSON(initialCmi as Record<string, string>);
    }
    window.API_1484_11 = apiInstance;
    apiRef.current = apiInstance;
    setApi(apiInstance);
  }
  setReady(true);

  return () => {
    if (scormVersion === "1.2") {
      if (window.API === apiRef.current) {
        window.API = undefined;
      }
    } else {
      if (window.API_1484_11 === apiRef.current) {
        window.API_1484_11 = undefined;
      }
    }
    apiRef.current = null;
    setApi(null);
    setReady(false);
  };
}, [courseId, scormVersion, initialCmi]);
```

Any framework can mirror this: on mount, build the API and attach to `window`; on unmount, detach.

### 3.3 Backend contract

Two endpoints. Auth on both is the same as the rest of your app — `scorm-again` posts via the iframe-parent's `fetch`, so cookie auth works automatically; bearer-token auth requires a fetch interceptor.

#### `GET /api/scorm/{courseId}`

- **Behavior.** Resolve the current user from the session. Load the enrollment for `(currentUserId, courseId)`. If found, return `{ cmiData: <object> }`. If not, return `{}`.
- **Status.** 200 in both cases.

#### `POST /api/scorm/{courseId}`

- **Body.** `{ runtimeData: { cmi: {...} } }`. Accept a bare `{ cmi: {...} }` as a forward-compat fallback.
- **Behavior.** Read `course.scorm_version`. Parse CMI per Section 4. Upsert the enrollment by `(userId, courseId)`. Set `completed_at = now` when status is `completed` or `passed`.
- **Response.** 200 with `{ result: "true" }` (this is what `scorm-again` expects from a successful commit).

#### Reference parsing branch

The version-aware parsing is the language-portable core. From [src/app/api/scorm/[courseId]/route.ts](../../src/app/api/scorm/[courseId]/route.ts) lines 105–146:

```typescript
if (course.scormVersion === "1.2") {
  const core = (cmi.core as Record<string, unknown>) ?? {};
  const lessonStatus = (core.lesson_status as string) ?? "not attempted";
  status = String(lessonStatus);
  const loc = (core.lesson_location as string)?.trim();
  if (loc) location = loc;
  const raw = core.score as Record<string, unknown> | undefined;
  if (raw != null && typeof raw.raw === "string") {
    const parsed = parseFloat(raw.raw as string);
    if (!Number.isNaN(parsed)) score = parsed;
  }
  const totalTime = core.total_time as string | undefined;
  timeSpent = parseScorm12Time(totalTime);
  if (["completed", "passed"].includes(status)) {
    completedAt = now;
  }
} else {
  const completionStatus =
    (cmi.completion_status as string) ?? "unknown";
  const successStatus = (cmi.success_status as string) ?? "unknown";
  status = completionStatus === "completed" ? "completed" : "incomplete";
  if (successStatus === "passed") status = "passed";
  if (successStatus === "failed") status = "failed";
  const loc = (cmi.location as string)?.trim();
  if (loc) location = loc;
  const scoreObj = cmi.score as Record<string, unknown> | undefined;
  if (scoreObj != null && scoreObj.scaled != null) {
    const scaledVal = scoreObj.scaled;
    const scaled =
      typeof scaledVal === "string"
        ? parseFloat(scaledVal)
        : typeof scaledVal === "number"
          ? scaledVal
          : NaN;
    if (!Number.isNaN(scaled)) score = scaled * 100;
  }
  const totalTime = cmi.total_time as string | undefined;
  timeSpent = parseScorm2004Time(totalTime);
  if (["completed", "passed"].includes(status)) {
    completedAt = now;
  }
}
```

#### Reference upsert shape

From [src/app/api/scorm/[courseId]/route.ts](../../src/app/api/scorm/[courseId]/route.ts) lines 148–177:

```typescript
await db
  .insert(enrollments)
  .values({
    id: enrollmentId,
    userId: DEMO_USER_ID,
    courseId,
    cmiData: cmi as Record<string, unknown>,
    location,
    status,
    score,
    timeSpent,
    lastAccessed: now,
    completedAt,
    updatedAt: now,
  })
  .onConflictDoUpdate({
    target: [enrollments.userId, enrollments.courseId],
    set: {
      cmiData: cmi as Record<string, unknown>,
      location,
      status,
      score,
      timeSpent,
      lastAccessed: now,
      completedAt,
      updatedAt: now,
    },
  });
```

The `onConflictDoUpdate` is the upsert — it depends on the `(userId, courseId)` unique constraint described in Section 3.4.

### 3.4 Data model

Three tables.

- **users** — `id`, `email`, `name`, `created_at`, `updated_at`. Whatever user model you already have works; SCORM needs a stable ID and nothing else.
- **courses** — `id`, `title`, `description`, `scorm_version` (`"1.2"` or `"2004"`), `entry_point`, `package_path`, `created_at`, `updated_at`. The version drives parsing (Section 4); `entry_point` + `package_path` build the iframe URL (Section 3.1).
- **enrollments** — `id`, `user_id`, `course_id`, `cmi_data` (JSON blob — the entire CMI object as `scorm-again` returns it), `location` (current bookmark string, denormalized from CMI for fast list display), `status` (normalized — see Section 4), `score` (numeric 0–100), `time_spent` (seconds), `last_accessed`, `completed_at`, `created_at`, `updated_at`. **Critical:** unique constraint on `(user_id, course_id)`. This is what makes the commit endpoint's upsert idempotent — without it, every commit creates a duplicate row. See [src/db/schema.ts](../../src/db/schema.ts) line 51.

Postgres DDL is in Appendix A.

---

## 4. CMI field mapping: 1.2 vs 2004

The single most valuable section if you're porting the backend to a non-TypeScript stack. SCORM 1.2 and 2004 use different CMI element paths and different value formats for the same conceptual data.

| Conceptual field | SCORM 1.2 path | SCORM 2004 path | Normalization | DB column |
| --- | --- | --- | --- | --- |
| Status | `cmi.core.lesson_status` (single field: `"not attempted"`, `"incomplete"`, `"completed"`, `"passed"`, `"failed"`) | `cmi.completion_status` (`"completed"` / `"incomplete"` / `"unknown"`) **and** `cmi.success_status` (`"passed"` / `"failed"` / `"unknown"`) | 1.2: pass through. 2004: combine — `success_status` overrides if not `"unknown"`, otherwise use `completion_status`. | `status` (text) |
| Score (0–100) | `cmi.core.score.raw` (string, 0–100) | `cmi.score.scaled` (number, 0–1) | 1.2: `parseFloat`. 2004: `scaled * 100`. | `score` (numeric) |
| Time spent | `cmi.core.total_time` (string `"HHHH:MM:SS.SS"`) | `cmi.total_time` (ISO 8601 `"PTnHnMnS"`) | Parse to seconds. See helpers below. | `time_spent` (numeric, seconds) |
| Location / bookmark | `cmi.core.lesson_location` (string, ≤ 255 chars) | `cmi.location` (string, ≤ 1000 chars) | Trim. Store both as `location`. | `location` (text) |
| Suspend data | `cmi.suspend_data` (string, ≤ 4096 chars) | `cmi.suspend_data` (string, ≤ 64000 chars) | Stored as part of `cmi_data` JSON blob; do not extract. | (inside `cmi_data`) |

### Status normalization rules

- **SCORM 1.2.** Pass through `cmi.core.lesson_status`. Default to `"not attempted"` if missing.
- **SCORM 2004.** Read both `completion_status` and `success_status`. Start with `completion_status === "completed" ? "completed" : "incomplete"`. Then if `success_status === "passed"` set status to `"passed"`; if `"failed"` set to `"failed"`. (Pass/fail wins because it's a stronger signal than completion alone.)
- **Trigger `completed_at`** when the normalized status is `"completed"` or `"passed"`.

The exact code is inlined in Section 3.3.

### Score normalization

- **SCORM 1.2.** `cmi.core.score.raw` arrives as a string. `parseFloat` it; treat the result as 0–100. Skip if `NaN`.
- **SCORM 2004.** `cmi.score.scaled` arrives as a number (or sometimes a string from older runtimes). Coerce to number, multiply by 100 to normalize to the same 0–100 scale as 1.2.

### Time format helpers

These two functions are short, standalone, and should be ported directly to your backend language. Both return seconds (float).

```typescript
// from src/app/api/scorm/[courseId]/route.ts (lines 11–19)
/** Parse SCORM 1.2 total_time (HHHH:MM:SS.SS) to seconds. */
function parseScorm12Time(totalTime: string | undefined): number {
  if (!totalTime || typeof totalTime !== "string") return 0;
  const parts = totalTime.trim().split(":");
  if (parts.length < 3) return 0;
  const hours = parseInt(parts[0]!, 10) || 0;
  const minutes = parseInt(parts[1]!, 10) || 0;
  const seconds = parseFloat(parts[2]!) || 0;
  return hours * 3600 + minutes * 60 + seconds;
}
```

```typescript
// from src/app/api/scorm/[courseId]/route.ts (lines 21–30)
/** Parse SCORM 2004 total_time (ISO 8601 duration PTnHnMnS) to seconds. */
function parseScorm2004Time(totalTime: string | undefined): number {
  if (!totalTime || typeof totalTime !== "string") return 0;
  const match = totalTime.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] ?? "0", 10);
  const minutes = parseInt(match[2] ?? "0", 10);
  const seconds = parseFloat(match[3] ?? "0");
  return hours * 3600 + minutes * 60 + seconds;
}
```

Note: `total_time` is the cumulative time across all sessions; `scorm-again` accumulates it for you. We store this directly in `time_spent`. If you also want per-session time, read `cmi.core.session_time` (1.2) or `cmi.session_time` (2004) on commit, but the POC does not.

### Location/bookmark caching

We extract `location` from CMI and store it in its own column on `enrollments`, in addition to the full `cmi_data` JSON blob. This lets the course-list page render "Step 4 of 12" or similar without parsing the JSON for every row. See [src/lib/scorm/location.ts](../../src/lib/scorm/location.ts) for our display formatting (UI sugar, not on the critical path).

---

## 5. Resume and reset

### Resume

No special "resume" endpoint is needed. The flow is:

1. Player page loads.
2. Frontend calls `GET /api/scorm/{courseId}` to fetch saved `cmi_data`.
3. Frontend creates the SCORM API and calls `apiInstance.loadFromJSON(cmi_data)` before the iframe mounts.
4. Iframe loads the package; SCO calls `LMSGetValue` for `lesson_location` / `location`, sees the saved bookmark, and navigates back to it.

Our reference passes `cmi_data` through as a server-component prop (no extra fetch on the client) — see [PlayerChrome.tsx](../../src/app/(pure-scorm)/pure-scorm/player/PlayerChrome.tsx) — but the contract is the same either way.

### Reset

Reset is destructive: clear `cmi_data`, `location`, `status`, `score`, `time_spent`, `completed_at` on the enrollment row. There is no per-attempt history (Section 8 gap #2).

```typescript
// from src/lib/actions/enrollment.ts (lines 11–28)
export async function resetEnrollment(userId: string, courseId: string) {
  await db
    .update(enrollments)
    .set({
      cmiData: null,
      location: null,
      status: "not attempted",
      score: null,
      timeSpent: null,
      completedAt: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(enrollments.userId, userId),
        eq(enrollments.courseId, courseId)
      )
    );
}
```

UX trigger pattern: `?start=fresh` query string on the player URL. The player page checks for it on load and runs the reset before fetching CMI — see [src/app/(pure-scorm)/pure-scorm/player/[courseId]/page.tsx](../../src/app/(pure-scorm)/pure-scorm/player/[courseId]/page.tsx) lines 18 and 30–32.

---

## 6. Auth

The POC hardcodes `DEMO_USER_ID = "demo-user"` in three places: [route.ts](../../src/app/api/scorm/[courseId]/route.ts), [course list page](../../src/app/(pure-scorm)/pure-scorm/page.tsx), and [player page](../../src/app/(pure-scorm)/pure-scorm/player/[courseId]/page.tsx). Replace with your session lookup.

---

## 7. Verification

### Test packages

scorm.com publishes free Golf Course test bundles for both SCORM versions. Use these to validate the runtime end-to-end before you touch real client content.

- **SCORM 1.2 — Basic Run-Time Calls** (start here):
  `https://scorm.com/wp-content/assets/golf_examples/PIFS/RuntimeBasicCalls_SCORM12.zip`
- **SCORM 2004 3rd Edition — Basic Run-Time Calls**:
  `https://scorm.com/wp-content/assets/golf_examples/PIFS/RuntimeBasicCalls_SCORM20043rdEdition.zip`
- **All Examples Bundle** (more variants — quizzes, branching, etc.):
  `https://scorm.com/wp-content/assets/golf_examples/PIFS/AllGolfExamples.zip`

Unzip into your storage layer (Section 3.1). Seed two course rows pointing at them — one for each version — to exercise both parsing branches.

### Manual smoke test

After wiring the runtime, walk through this checklist with the Golf Course packages:

1. **Course loads in iframe.** No console errors about missing `API` / `API_1484_11`. If you see them, the API was attached after the iframe loaded — fix the gating (Section 3.2 invariant #2).
2. **CMI round-trips.** Open devtools network tab; watch for POSTs to `/api/scorm/{courseId}`. Inspect the body — it should contain `runtimeData.cmi` with the values the SCO has set so far.
3. **Status transitions.** Status moves from `not attempted` → `incomplete` → `completed` (or `passed`) as you progress. Check the DB directly to confirm.
4. **Score is captured.** Test with a quiz package from the All Examples bundle. After completion, `enrollments.score` should be 0–100.
5. **Resume works.** Close the tab mid-course. Re-open the player. The SCO should resume at the same step. Validate by checking that `cmi.core.lesson_location` (1.2) or `cmi.location` (2004) round-tripped through your storage.
6. **Upsert is idempotent.** Trigger two commits in quick succession. Confirm only **one** enrollment row exists for `(user, course)` — the unique constraint (Section 3.4) is doing its job.

---

## 8. Known POC gaps

These are issues in the POC implementation you should be aware of before you ship.

1. **`initialCmi` reference identity bug.** [src/lib/scorm/ScormProvider.tsx](../../src/lib/scorm/ScormProvider.tsx) line 91 includes `initialCmi` (an object) in `useEffect` deps. Our parent is a server component so the prop's identity is stable in practice, but a client-side parent that re-renders with a new object literal will tear down and re-create the SCORM API mid-course — losing in-flight state. **Fix direction:** treat `initialCmi` as a one-time init value via `useRef`, or only depend on `courseId` and `scormVersion` and apply CMI changes via an explicit `loadFromJSON` call.

2. **No multi-attempt history.** Schema has one row per `(user, course)`; every reset destroys the previous attempt. If your domain requires per-attempt records (compliance, retraining tracking, quiz analytics), add an `attempts` table keyed by enrollment id with its own `cmi_data` snapshot per attempt. Consider whether `enrollments` becomes a "current attempt" pointer or a denormalized rollup.

3. **Concurrent sessions are last-write-wins.** Two tabs open on the same course will both commit; whichever POST arrives later wins. Acceptable for a POC, often not for production. **Fix directions:** optimistic concurrency via an `updated_at` precondition on the upsert; or single-active-session enforcement at the player page (e.g. a session lock that the player acquires on mount).

4. **Suspend data size limits.** SCORM 1.2 spec is 4096 chars; 2004 is 64000. Some packages base64-encode JSON state into `cmi.suspend_data` and silently exceed the limit — the SCO **doesn't see an error**, it just truncates and resume breaks subtly. Our DB column is `jsonb` with no length cap, so we'll store whatever the SCO sends, but the SCO is the one truncating before it ever reaches us. **Fix direction:** monitor `suspend_data.length` server-side and warn ops when it approaches the limit; or constrain content authoring to known-small suspend payloads; or use SCORM 2004 only for content that's known to suspend a lot.

---

## 9. Not in scope

The POC deliberately did not address:

- xAPI / Tin Can / cmi5 — newer learning standards beyond SCORM, with a different runtime.
- Multi-attempt history (see Section 8 gap #2).
- Hybrid native + SCORM lessons — content authored natively with SCORM embedded only for complex interactions.
- Authoring tools / SCORM package creation — we consume packages, we don't make them.
- Reporting / analytics dashboards — the POC has zero. CMI lives in the DB; querying is up to you.
- `imsmanifest.xml` parsing or package validation — the POC trusts seeded `entry_point` values. Production likely needs an upload-time parser that reads the manifest, validates it, and extracts `entry_point` automatically.
- LRS (Learning Record Store) integration.

---

## 10. Reference implementation file map

If you have access to the source repo, these are the SCORM-related files. Everything else in the repo (Hybrid POC, Studio, TipTap, UploadThing) is unrelated.

| Path | Purpose |
| --- | --- |
| [src/lib/scorm/ScormProvider.tsx](../../src/lib/scorm/ScormProvider.tsx) | React context: attaches `scorm-again` API to `window`, gates iframe behind init |
| [src/lib/scorm/location.ts](../../src/lib/scorm/location.ts) | Pure helpers to read/format `cmi.*.location` for display |
| [src/components/ScormPlayer.tsx](../../src/components/ScormPlayer.tsx) | Iframe wrapper: `src = packagePath/entryPoint` + loading state |
| [src/components/ScormLocationDisplay.tsx](../../src/components/ScormLocationDisplay.tsx) | Live step indicator: subscribes to `SetValue` events |
| [src/app/api/scorm/[courseId]/route.ts](../../src/app/api/scorm/[courseId]/route.ts) | GET/POST CMI, version-aware parsing, upsert |
| [src/lib/actions/enrollment.ts](../../src/lib/actions/enrollment.ts) | Server action: clear enrollment to start fresh |
| [src/db/schema.ts](../../src/db/schema.ts) | Drizzle table definitions (users / courses / enrollments) |
| [src/app/(pure-scorm)/pure-scorm/page.tsx](../../src/app/(pure-scorm)/pure-scorm/page.tsx) | Course list with progress + Open / Continue actions |
| [src/app/(pure-scorm)/pure-scorm/player/[courseId]/page.tsx](../../src/app/(pure-scorm)/pure-scorm/player/[courseId]/page.tsx) | Server component: load course + enrollment, hand to player |
| [src/app/(pure-scorm)/pure-scorm/player/PlayerChrome.tsx](../../src/app/(pure-scorm)/pure-scorm/player/PlayerChrome.tsx) | Client wrapper: `ScormProvider` + `ScormPlayer` + chrome |

---

## Appendix A — Postgres DDL

Vanilla Postgres translation of [src/db/schema.ts](../../src/db/schema.ts). IDs are `text` so you can pick your own ID strategy (cuid2, ulid, uuid, etc.).

```sql
CREATE TABLE users (
  id          text PRIMARY KEY,
  email       text NOT NULL UNIQUE,
  name        text,
  created_at  timestamp NOT NULL DEFAULT now(),
  updated_at  timestamp NOT NULL DEFAULT now()
);

CREATE TABLE courses (
  id             text PRIMARY KEY,
  title          text NOT NULL,
  description    text,
  scorm_version  text NOT NULL,           -- "1.2" or "2004"
  entry_point    text NOT NULL,           -- e.g. "shared/launchpage.html"
  package_path   text NOT NULL,           -- same-origin base path to the unzipped package
  created_at     timestamp NOT NULL DEFAULT now(),
  updated_at     timestamp NOT NULL DEFAULT now()
);

CREATE TABLE enrollments (
  id             text PRIMARY KEY,
  user_id        text NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
  course_id      text NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  cmi_data       jsonb,                   -- full CMI object as scorm-again returns it
  location       text,                    -- denormalized bookmark (cmi.core.lesson_location | cmi.location)
  status         text NOT NULL,           -- normalized: "not attempted" | "incomplete" | "completed" | "passed" | "failed"
  score          real,                    -- normalized 0-100
  time_spent     real,                    -- seconds (cumulative total_time)
  last_accessed  timestamp,
  completed_at   timestamp,
  created_at     timestamp NOT NULL DEFAULT now(),
  updated_at     timestamp NOT NULL DEFAULT now(),
  CONSTRAINT enrollments_user_course_unique UNIQUE (user_id, course_id)
);
```

The `UNIQUE (user_id, course_id)` constraint is what lets the commit endpoint do an idempotent upsert (Section 3.3).

---

## Appendix B — Dependency note

The POC pins `scorm-again` at `^3.0.1` (see [package.json](../../package.json) line 35).

```json
"scorm-again": "^3.0.1"
```

The library has stayed API-compatible across the 2.x → 3.x range for the methods this guide uses (`Scorm12API`, `Scorm2004API`, `loadFromJSON`, `on`, `off`, the settings object). If you pin to a newer version, verify the settings shape against their release notes before assuming the snippets in Section 3.2 still apply.
