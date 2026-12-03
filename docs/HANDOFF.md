# Handoff: Leader's Drive (paste into a new chat)

## What this is
Leader's Drive is a hackathon project: gamified onboarding for new Škoda managers, in English and Czech. A new leader is a **pilot**. Every finished topic (one document group) installs a part on their car. HR admins only manage content and never see one person's progress. The backend enforces this. Read `AGENTS.md` and `README.md` first. Their rules apply: synthetic data only, no secrets in git, don't commit `data/raw` or `data/processed`, and keep README and `.env.example` accurate. One small piece of user-facing copy must contain "the rubber duck has approved this message".

Submission deadline: last commit before **Fri 4 Dec 2026, 10:30**.

## Stack and how to run
- Next.js 15 App Router + React 19, TypeScript, Tailwind 4 (use `@utility`, not `@apply` on component classes), next-intl 4 (the locale comes from a cookie or the user, not the URL), Prisma 6 + Postgres 16, pg-boss 12, zod 4, Vitest, Playwright.
- **Everything runs in Docker Compose.** The host has no usable Node. Docker is rootless, so don't add `user:` to compose.
- Commands:
  - `cp .env.example .env`
  - `make setup`, then `make ingest`, then `make demo` (optional), then `make run`. The app is on http://localhost:3000.
  - `make test` (40 unit tests), `make typecheck`, `make e2e` (17 passed, 1 skipped; start the app first).
  - Rebuild after code changes: `docker compose up -d --build app worker`.
  - Screenshots: `docker compose run --rm -T --entrypoint "" e2e sh -c "node scripts/shot.mjs pilot /pit /pit/missions"`. Files go to `.shots/`. Add `-e UI_LANG=cs` for the Czech view (it switches back after) and `-e ONLY=mobile` for the phone only. Inside Docker the e2e base URL is `http://pitlane:3000`, because Chrome forces HTTPS for the host name `app`.
  - If typecheck fails on deleted pages, run `rm -rf .next`.
- Git: commits are on `main`. **The push fails on this machine (no GitHub credentials).** The user pushes with `git push origin main`.

## Logins (one login page for everyone)
- `pilot` / `changeme` is the example person **Jana Nováková**, set by `APP_PILOT_NAME`. She has demo progress from `make demo` (`DEMO_STAGES=2`).
- `admin` / `changeme` is an HR admin (`APP_ADMIN_NAME`, default "Petr Svoboda"). The admin starts in the HR view. The **HR admin | Manager** toggle in the header switches to their own manager (pilot) view, which has pilot rights only.
- How it works: `effectiveRole(accountRole, mode)` in `src/server/policy.ts`, the `pl_mode` cookie (`MODE_COOKIE`), `switchViewAction` in `src/server/actions/auth.ts`, and the session's `role` (effective) and `accountRole`. Middleware and `requirePage`/`requireAction` both check the effective role.

## Screens
- **Pilot `/pit`:**
  - **Garage** (main menu): an SVG car with installed, next and missing parts, plus a Continue button.
  - Menu: Tuning (`/pit/tuning`, coming soon), Route map, Škopilot (coming soon).
  - Stats: Level X of N, km, parts, active days. STK and the fuel stat were removed on purpose.
- **Route map `/pit/missions`:**
  - `src/components/RouteMap.tsx` draws a winding SVG road with one stop per topic and the car at the current stop.
  - A grid of mission formats comes from `config/mission-formats.json`. A format is live when a published mission uses its type; the rest show "soon".
  - Below that: each stage's missions, then side and pit-stop quests.
- **Mission page:** reading content, quiz with answer checking, explanation and source quote, a checklist (shown as "Real-life activity") or a reflection, and a celebration screen.
- **Profile `/pit/profile`:** read-only.
- **HR `/hr`:** documents table with **Upload document** (`/hr/upload`, `uploadDocumentAction` in `src/server/actions/hr.ts`), and a document preview with "Upload a new version" and "Publish all drafts". Uploads create draft missions. Routes, Missions & parts and Analytics are coming soon.
- **Header:** logo, name, level chip, notifications (one inline pill plus a bell), EN/CS switch, view switch (admins only), sign out.

## Key code
- Content: `pipelines/ingest.ts` and `pipelines/lib/*`.
  - The extract → chunk → generate steps use the offline generator. Claude runs only if `LLM_API_KEY` is set (model `claude-opus-5-5`).
  - Topics are mapped in `config/document-groups.json`.
  - `src/server/content/service.ts` holds `ingestDocument()`. It skips documents whose content hash hasn't changed, and a changed document creates a "what changed" pit stop.
- Planning: `src/server/scheduler/plan.ts` holds `planMissions()`, a pure tested function. `replanAll` and `replanPilot` are in `service.ts`. The journey length comes from `config/app.json`.
- Progress: `src/lib/progress.ts` (10 car parts plus a SPOILER bonus, `KM_PER_XP=2`), `src/server/pilot/{catalog,garage,progress}.ts`.
- Seed: `prisma/seed/users.ts`. Every account has a pilot profile.
- Demo progress: `pipelines/demo-progress.ts`.
- UI text: `messages/en.json` and `messages/cs.json`. A unit test checks that both have the same keys.
- Architecture for IT, in plain words: `docs/ARCHITECTURE.md`. It covers how company systems connect.
  - **Works now:** `data/raw` + `make ingest`.
  - **Planned:** SharePoint/Confluence adapters, the HR system feed, `POST /api/content` (`CONTENT_API_TOKEN`, endpoint not built yet), signed webhooks, Entra ID SSO (stubbed).

## Known small issues and next ideas
- Fixed: the header chip now names the next part ("LVL 2 · next: Wheels"), the same one the car shows.
- Fixed: topic names come from `config/document-groups.json` in the reader's language (`src/lib/topics.ts`). Missions that exist in only one language show "Available in Czech/English only". The mission text itself stays in its source language.
- Route map formats: "Interactive scenario" and "AI / digital assistant" were removed on request (`config/mission-formats.json`).
- Checked: garage, route map and profile on a phone and in Czech. The mobile "Sign out" no longer wraps.
- Roadmap features stay "coming soon": lootboxes, tuning, leaderboard, races, reminders, HR tagging and mission editing, content API, side quests and challenges, personalisation.

## How the user likes to work
- Short time boxes (often 20 minutes). Commit (and try to push) after each round.
- Keep it game-like, close to their "Leader Drive" deck. Don't remove features: mark them "coming soon".
- Don't hard-code values: use config files or `.env`.
- Proper translations, never mixed EN/CS.
- Explain things simply for the non-IT team members.
