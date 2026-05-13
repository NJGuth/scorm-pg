# SCORM POC — Phase 2: Hybrid POC and polish (Phases 5–6)

Scope: POC B (native + SCORM hybrid) and final polish. Assumes [Phase-1.md](Phase-1.md) (Pure SCORM) is complete.

**Reference**: [project-plan.md](project-plan.md), [.cursor/rules/standards.md](../rules/standards.md).

---

## Prerequisites

- Phase 1–4 done: DB (users, courses, enrollments), home page, Pure SCORM route group, ScormProvider, ScormPlayer, API route, course list, and player page all working.

---

## Phase 5: POC B — Hybrid (native + SCORM)

**5.1 Dependencies and schema (if not already present)**

- Add TipTap packages: `@tiptap/react` and any required TipTap extensions for the viewer (e.g. StarterKit or minimal set for read-only JSON).
- Ensure schema has `lessons` and `lesson_components` tables; add and run migrations if they were deferred from Phase 1.

**5.2 Hybrid route group and layout**

- `src/app/(hybrid)/layout.tsx`: Content/lesson layout — centered column, max-width, space for breadcrumbs/nav.

**5.3 TipTap and content**

- Use TipTap to render stored lesson content (JSON). Add a simple viewer component that receives JSON and renders with the same schema used in the editor (read-only). No authoring UI required for POC — seed can store minimal JSON.

**5.4 NativeQuiz**

- Add `src/components/NativeQuiz.tsx`: props = questions (array of { question, options, correctIndex }), `onComplete(results)`. Local state for selections; on submit compute score and call `onComplete`. Optional: persist via server action (useActionState) if you want results in DB for POC B.

**5.5 Hybrid lesson page**

- `src/app/(hybrid)/hybrid/page.tsx`: List lessons (from `lessons` table); link to `/hybrid/lesson/[lessonId]`.
- `src/app/(hybrid)/hybrid/lesson/[lessonId]/page.tsx`: Fetch lesson + `lesson_components` ordered by `order`. Map each component by `type`: `text` → TipTap viewer, `video` → simple video embed, `quiz` → NativeQuiz, `scorm` → ScormPlayer (wrapped in ScormProvider if needed). Track completion only in UI for POC unless you add a simple “complete” action.

**5.6 Seed (POC B data)**

- Extend `scripts/seed.ts` (or add a separate seed step): at least one lesson with `lesson_components` of types text, quiz, and scorm so all component types can coexist on one page.

---

## Phase 6: Polish and verification

- **Root layout**: Update metadata (title/description) for SCORM POC.
- **Errors**: 404 for unknown course/lesson; optional error boundary for player.
- **Success criteria (POC B)**:
  - Native text content renders.
  - Native quiz works and saves results (if implemented).
  - SCORM component loads within the lesson.
  - All component types can coexist on one lesson page.

---

## File summary (Phase 2)

| Area  | Files |
| ----- | ----- |
| POC B | `src/app/(hybrid)/layout.tsx`, `src/app/(hybrid)/hybrid/page.tsx`, `src/app/(hybrid)/hybrid/lesson/[lessonId]/page.tsx`, `src/components/NativeQuiz.tsx`, TipTap viewer component |
| Seed  | `scripts/seed.ts` (extended with lessons + lesson_components) |

---

## Order of implementation

1. Phase 5: Hybrid layout, TipTap viewer, NativeQuiz, lesson list and lesson page, seed data.
2. Phase 6: Metadata, error handling, and success-criteria check for POC B.
