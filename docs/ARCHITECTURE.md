# Leader's Drive: how it works

This page explains the app in plain words, with a technical note under each part for IT.

## The idea

HR already has the onboarding documents: decks, Word files, PDFs. Leader's Drive reads them, turns them into short missions (quizzes, real-life activities, reflections), spreads them over the first months, and shows the new leader's progress as a car being built.

```
 Company documents          Leader's Drive                          People
 ─────────────────     ┌───────────────────────────────┐
 SharePoint, wiki,     │ 1. Ingest: read + cut text    │
 HR system, data/raw ─▶│ 2. Generate missions          │──▶ Pilot (new leader): garage, route map, missions
                       │ 3. Plan the weeks per person  │
                       │ 4. Track your own progress    │──▶ HR admin: documents, previews, publishing
                       └──────────────┬────────────────┘
                                      ▼
                                 PostgreSQL database
```

## The parts

### 1. One login, two roles

Everyone uses the same login page. The account's role decides what you see:
- **Pilot**: a normal user who plays the game.
- **HR admin**: manages the content. An admin is also a manager: the **HR admin | Manager** toggle in the header switches to the manager (pilot) view.

The two views never mix. In the pilot view an admin has only pilot rights. In the HR view nobody can see one person's progress.

> IT: roles live in `User.role`, and permissions in one table in `src/server/policy.ts`. The `pl_mode` cookie switches an admin's view (`effectiveRole`). Rights are checked twice: in `src/middleware.ts` and again on the server for every page and action. The dev login (`AUTH_PROVIDER=dev`) can be replaced by Entra ID / Azure AD single sign-on behind the `AuthProvider` interface in `src/server/auth/providers.ts`. That provider is a stub for now.

### 2. Getting documents in (ingest)

Think of it as a mail room. A document comes in, its text is taken out and cut into small pieces, and each piece becomes material for missions.

1. `config/document-groups.json` lists which files belong together, for example the English and Czech versions of one topic.
2. `make ingest` reads PDF, Word, PowerPoint and Markdown files.
3. If a document has not changed, it is skipped. If it has changed, a new version is saved and pilots who already finished that topic get a short "what changed" pit stop.

> IT: the code is in `pipelines/ingest.ts` and `pipelines/lib/extract.ts`. Documents are stored as `Document` → `DocumentVersion` → `Chunk`. Versions are matched by a hash of the content. The core function is `ingestDocument()` in `src/server/content/service.ts`. It does not care where a file came from, so any other source can call it.

### 3. Missions

Each document becomes 1–3 missions. Every quiz question keeps the exact sentence it came from, so HR can check that nothing was made up.

- Today the missions are made **offline**, with simple rules and no AI. That is free and gives the same result every time.
- With an `LLM_API_KEY` set, **Claude** writes better missions. It uses the same interface and the prompt in `config/prompts/mission-generation.md`.

The formats on the route map come from `config/mission-formats.json`. Text, quiz, scenario, reflection, real-life activity and discovery task work now. Video, podcast, learning module and AI assistant are marked "soon".

### 4. Planning (who does what, when)

Each pilot gets a plan for their first months. Mandatory topics come first, and no week is overloaded. The length of the plan comes from `config/app.json` (default 180 days), not from the code.

> IT: `planMissions()` in `src/server/scheduler/plan.ts` is a pure function with unit tests. It is rerun when content is published.

### 5. The game

- **Garage**: your car. Every finished topic installs a part.
- **Route map**: the road through all topics, with your car at the current stop.
- **Profile**: your own stats. Only you see them.
- **Tuning, Škopilot, leaderboard, races**: coming soon. The database tables for them already exist.

## How to plug in your systems

You don't need to rebuild anything: each source only needs a small adapter that hands files to the same ingest function.

| Your system | How it connects | Status |
|---|---|---|
| Files in a folder (`data/raw/`) | `make ingest` | Works now |
| HR uploads a file in the app | **Upload document** on the HR page (`/hr/upload`), or **Upload a new version** on a document | Works now: missions are created as drafts, HR publishes them |
| SharePoint / OneDrive / Confluence | A small job that downloads changed files, then calls `ingestDocument()` | Planned: one adapter per source |
| HR system (Workday, SAP SuccessFactors…) | Sends a new manager's name, department and start date, so their plan is made automatically | Planned: fills `PilotProfile` |
| Any system that can send HTTP | `POST /api/content` with a token (`CONTENT_API_TOKEN`) | Planned: the token setting is in `.env.example`, the endpoint is not built yet |
| Change notifications | Webhook signed with `WEBHOOK_SECRET` that triggers a re-ingest | Planned |
| Company login | Entra ID single sign-on (`AUTH_PROVIDER=entra`) | Stubbed |

**To add a new topic today:**
1. Put the files in `data/raw/`.
2. Add an entry to `config/document-groups.json`.
3. Run `make ingest`.

No code changes are needed.

## Where things are

| Folder | What's inside |
|---|---|
| `src/app` | Screens: `/pit` for pilots, `/hr` for admins, `/login` |
| `src/server` | Rules, database access, planning, content processing |
| `pipelines` | The document reader and mission maker, plus `make ingest` and `make demo` |
| `config` | Settings you can change without coding: documents, journeys, Škoda models, mission formats |
| `messages` | All English and Czech text |
| `prisma` | Database structure and test accounts |

## Privacy in one sentence

HR manages content and never sees one person's progress. Public features, when they arrive, will show only a random nickname.
