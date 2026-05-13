# SCORM POC - Cursor Project Plan

## Goal

Build a proof-of-concept demonstrating that we can host and play SCORM content without relying on a third-party LMS (like Thinkific), tracking learner progress in our own database.

---

## Coding Standards

**IMPORTANT**: Follow the coding standards defined in `standards.md`. This includes patterns for:

- useActionState for form handling
- Server actions
- Other project conventions

Reference this file before implementing any components or API logic.

---

## App Structure

The app should have a **home page** that links to each POC. Each POC lives in its own route group with its own layout.

```
/                     → Home page with links to both POCs
/pure-scorm           → POC A: Full SCORM experience
/hybrid               → POC B: Native + SCORM hybrid experience
```

Each POC should feel like its own mini-app with a dedicated layout appropriate to its use case.

---

## Two POC Variants to Build

### POC A: Full SCORM

A complete course running entirely in a SCORM package embedded in our app.

**Proves**: We can host, play, and track SCORM content independently.

### POC B: Hybrid (Native + SCORM)

Content authored natively (TipTap) with SCORM embedded only for complex interactions (simulations, branching scenarios).

**Proves**: We can mix our own content with SCORM "widgets" for advanced interactivity.

---

## Tech Stack

| Component        | Technology                |
| ---------------- | ------------------------- |
| Framework        | Next.js 14+ (App Router)  |
| Database         | Neon Postgres             |
| ORM              | Drizzle                   |
| SCORM Runtime    | scorm-again (npm package) |
| Rich Text Editor | TipTap (for POC B)        |
| Styling          | Tailwind CSS              |

---

## Sample SCORM Packages

Download these from scorm.com for testing:

**SCORM 1.2 - Basic Run-Time Calls** (start with this)

```
https://scorm.com/wp-content/assets/golf_examples/PIFS/RuntimeBasicCalls_SCORM12.zip
```

**SCORM 2004 3rd Edition - Basic Run-Time Calls**

```
https://scorm.com/wp-content/assets/golf_examples/PIFS/RuntimeBasicCalls_SCORM20043rdEdition.zip
```

**All Examples Bundle**

```
https://scorm.com/wp-content/assets/golf_examples/PIFS/AllGolfExamples.zip
```

After downloading, unzip into `public/scorm-packages/`.

---

## Project Structure

```
scorm-poc/
├── drizzle.config.ts
├── standards.md                        # Coding standards - FOLLOW THIS
├── public/
│   └── scorm-packages/
│       ├── golf-course-12/             # Unzipped SCORM 1.2 content
│       └── golf-course-2004/           # Unzipped SCORM 2004 content
├── scripts/
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Home page - links to both POCs
│   │   ├── layout.tsx                  # Root layout
│   │   │
│   │   ├── (pure-scorm)/               # Route group for POC A
│   │   │   ├── layout.tsx              # POC A layout (full-screen player style)
│   │   │   └── pure-scorm/
│   │   │       ├── page.tsx            # Course list for pure SCORM
│   │   │       └── player/
│   │   │           └── [courseId]/
│   │   │               └── page.tsx    # SCORM player page
│   │   │
│   │   ├── (hybrid)/                   # Route group for POC B
│   │   │   ├── layout.tsx              # POC B layout (content/lesson style)
│   │   │   └── hybrid/
│   │   │       ├── page.tsx            # Lesson list for hybrid
│   │   │       └── lesson/
│   │   │           └── [lessonId]/
│   │   │               └── page.tsx    # Hybrid lesson page
│   │   │
│   │   └── api/
│   │       └── scorm/
│   │           └── [courseId]/
│   │               └── route.ts        # GET/POST CMI data
│   │
│   ├── components/
│   │   ├── ScormPlayer.tsx             # Iframe wrapper with SCORM init
│   │   ├── NativeQuiz.tsx              # Simple quiz component (POC B)
│   │   └── ProgressBar.tsx
│   ├── db/
│   │   ├── index.ts                    # Drizzle client
│   │   └── schema.ts                   # Database tables
│   └── lib/
│       └── scorm/
│           └── ScormProvider.tsx       # React context for SCORM API
└── package.json
```

---

## Database Schema

### Tables Needed

**users**

- id, email, name, timestamps

**courses**

- id, title, description, scormVersion ("1.2" or "2004"), entryPoint, packagePath, timestamps

**enrollments**

- id, userId, courseId, cmiData (JSON), status, score, timeSpent, lastAccessed, completedAt, timestamps
- Unique constraint on (userId, courseId)

**lessons** (POC B)

- id, title, content (JSON for TipTap), order, timestamps

**lesson_components** (POC B)

- id, lessonId, type ("text", "video", "quiz", "scorm"), content (JSON), order, timestamps

---

## POC Layouts

### POC A Layout (Pure SCORM)

**Style**: Full-screen player experience

**Characteristics**:

- Minimal chrome - maximize space for SCORM content
- Header with course title, status, exit button
- Player takes up remaining viewport height
- No sidebar distractions

### POC B Layout (Hybrid)

**Style**: Content/lesson reading experience

**Characteristics**:

- Centered content column (max-width for readability)
- More traditional page layout
- Room for lesson navigation or breadcrumbs
- Components stack vertically within the lesson

---

## Key Components to Build

### 0. Home Page

**Purpose**: Landing page with clear navigation to both POCs.

**Behavior**:

- Display project title and brief description
- Two prominent cards/links:
  - "Pure SCORM" → `/pure-scorm` - POC A
  - "Hybrid" → `/hybrid` - POC B
- Each card should briefly explain what that POC demonstrates

### 1. ScormProvider (React Context)

**Purpose**: Initialize the scorm-again library and make the SCORM API available to child components.

**Behavior**:

- On mount, create either `Scorm12API` or `Scorm2004API` based on course version
- Attach to `window.API` (SCORM 1.2) or `window.API_1484_11` (SCORM 2004)
- Load any existing CMI data from database
- Listen for commit events and POST data to API route
- Cleanup on unmount

### 2. ScormPlayer Component

**Purpose**: Render the SCORM content in an iframe.

**Behavior**:

- Accept packagePath and entryPoint as props
- Construct the content URL: `${packagePath}/${entryPoint}`
- Show loading state while iframe loads
- Optionally listen for status changes via SCORM API events

### 3. API Route: /api/scorm/[courseId]

**GET**: Return existing CMI data for the user's enrollment (if any)

**POST**:

- Receive CMI data from scorm-again on commit
- Extract status, score, timeSpent from CMI structure
- Upsert enrollment record in database

### 4. Player Page

**Purpose**: Server component that loads course data and renders the player.

**Behavior**:

- Fetch course from database
- Fetch existing enrollment (if any)
- Render header with course title and status
- Wrap ScormPlayer in ScormProvider with initial data

### 5. Home Page

**Purpose**: Simple course list to launch courses.

**Behavior**:

- List all courses from database
- Show enrollment status for each
- Link to player page

---

## POC B Additional Components

### NativeQuiz Component

**Purpose**: Simple multiple-choice quiz built in React.

**Behavior**:

- Accept array of questions with options
- Track selected answers
- Calculate score on completion
- Call onComplete callback with results

### Hybrid Lesson Page

**Purpose**: Render a lesson that mixes native content with embedded SCORM.

**Behavior**:

- Fetch lesson and its components from database
- Render each component based on type:
  - "text" → TipTap content viewer
  - "video" → Video embed
  - "quiz" → NativeQuiz component
  - "scorm" → ScormPlayer in a container
- Track overall lesson completion

---

## How scorm-again Works

The `scorm-again` npm package provides a JavaScript implementation of the SCORM runtime API.

**Key concepts**:

- SCORM content expects to find `window.API` (1.2) or `window.API_1484_11` (2004)
- The content calls methods like `LMSInitialize()`, `LMSSetValue()`, `LMSCommit()`, `LMSFinish()`
- scorm-again intercepts these calls and can POST data to your backend

**Configuration options to use**:

- `autocommit: true` - Automatically commit after SetValue calls
- `autocommitSeconds: 30` - Debounce commits
- `lmsCommitUrl` - Your API endpoint for saving data

**Events to listen for**:

- `LMSInitialize` - Course started
- `LMSCommit` - Data being saved
- `LMSFinish` - Course ended
- `SetValue.cmi.*` - Any value changed

---

## SCORM Data Structure

### SCORM 1.2

```
cmi.core.lesson_status    → "completed", "incomplete", "passed", "failed"
cmi.core.score.raw        → 0-100
cmi.core.session_time     → "HH:MM:SS"
cmi.suspend_data          → String (max 4096 chars) for bookmarking
cmi.core.lesson_location  → String for position in course
```

### SCORM 2004

```
cmi.completion_status     → "completed", "incomplete"
cmi.success_status        → "passed", "failed", "unknown"
cmi.score.scaled          → 0 to 1
cmi.session_time          → ISO 8601 duration
cmi.suspend_data          → String (max 64000 chars)
cmi.location              → String for position
```

---

## Setup Steps

1. **Create Next.js project**

   ```bash
   npx create-next-app@latest scorm-poc --typescript --tailwind --app --src-dir
   ```

2. **Install dependencies**

   ```bash
   npm install scorm-again drizzle-orm @neondatabase/serverless @paralleldrive/cuid2
   npm install -D drizzle-kit
   ```

3. **Set up Neon database**
   - Create database at neon.tech
   - Add DATABASE_URL to .env

4. **Create Drizzle schema and push**

   ```bash
   npx drizzle-kit push:pg
   ```

5. **Download and unzip SCORM packages**
   - Place in `public/scorm-packages/`

6. **Seed database with test data**
   - Create demo user
   - Create course records pointing to SCORM packages

7. **Build components in order**
   - Database client
   - ScormProvider
   - ScormPlayer
   - API route
   - Player page
   - Home page

8. **Test the flow**
   - Launch course
   - Progress through content
   - Close and reopen - verify resume works
   - Complete course - verify status saved

---

## Success Criteria

### POC A

- [ ] SCORM content loads and plays in iframe
- [ ] SCORM API is found by content (no console errors)
- [ ] Progress saves to database on commit
- [ ] Closing and reopening resumes from last position
- [ ] Completion status is captured
- [ ] Score is captured (if applicable)

### POC B

- [ ] Native text content renders
- [ ] Native quiz works and saves results
- [ ] SCORM component loads within the lesson
- [ ] All component types can coexist on one page

---

## Notes

### SCORM 1.2 vs 2004 Quick Reference

| Aspect       | SCORM 1.2                    | SCORM 2004                                      |
| ------------ | ---------------------------- | ----------------------------------------------- |
| API object   | `window.API`                 | `window.API_1484_11`                            |
| Status       | Single `lesson_status`       | Separate `completion_status` + `success_status` |
| Score        | `cmi.core.score.raw` (0-100) | `cmi.score.scaled` (0-1)                        |
| Suspend data | 4,096 chars max              | 64,000 chars max                                |

### What We Control vs What SCORM Controls

**We control:**

- Page layout around the player
- Branding, navigation, progress indicators
- When to load/unload the course

**SCORM package controls:**

- Visual design inside the player
- Course navigation and flow
- Quiz UI and interactions
- All content presentation
