# Project context (read first)

@AGENTS.md

Full context lives in `docs/`:

- `docs/CONTEXT.md` — what we are building, stack, structure, decisions
- `docs/ROADMAP.md` — phases and current status
- `docs/DESIGN.md` — palette, typography, motion rules
- `docs/CHANGELOG.md` — detailed, file-by-file change log (update with every change)
- `docs/HOSTING.md` — handoff for the separate PHP host edition (its own repo); this repo stays the Next.js version

## Working rules (owner's instructions, follow strictly)

1. **Git**: work on `master`, push directly to `master`. Commits must be authored as the repo owner (`SAMAN <samanellahi79@gmail.com>`) so his GitHub contributions count. Set `git config user.name/user.email` locally before committing.
2. **How to push code**: attach the repo to the session with push access, clone it and use plain `git push`. Never use the npm sandbox / terminal_run MCP to write or push code.
3. **Packages**: the npm sandbox MCP is allowed ONLY to install packages (so `package.json` and the lockfile stay valid). Tell the owner what you will install BEFORE installing.
4. **No tests, no builds, no lint runs** until the owner explicitly asks.
5. **Context sync**: after EVERY change that affects the project (new feature, file structure, dependency, decision, design token, phase progress) update `docs/CONTEXT.md`, `docs/ROADMAP.md`, `docs/DESIGN.md` (whichever apply) and this file in the same commit.
6. Language: site is Persian (RTL) first. UI copy in Persian, code, comments and docs in English. Talk to the owner in casual Persian.
7. Use logical Tailwind properties (`ms-`, `pe-`, `start-`) because of RTL. Motion must be subtle and respect `prefers-reduced-motion`.
8. Next.js here is a new version: read `node_modules/next/dist/docs/` before writing framework code (see AGENTS.md).
9. **Cache Components is ON** (`cacheComponents: true` in `next.config.ts`). In Server Components never read unstable values during prerender (`new Date()`, `Date.now()`, `Math.random()`, `cookies()`, `headers()`) unless wrapped in `"use cache"` or a `<Suspense>` boundary. This broke the first Vercel deploy (Footer year).
10. Deploy: Vercel project `nima-bagherzadeh` (team `saman2080`) auto-deploys `master`. When a deploy fails, read its build log with the Vercel MCP (`list_deployment_events`), fix, push, and check the new deployment. This does not count as running a build locally.
11. Prisma is pinned to **7.x** (`prisma@7`, `@prisma/client@7`). Prisma 8 is still a release candidate without `schema.prisma`/`migrate`; do not upgrade. The Prisma CLI is not available in the cloud session, so migration SQL is written by hand in Prisma's format; keep `schema.prisma` and `migration.sql` in sync.
12. Admin panel (phase 3): every page and Server Action under `/admin` must call `requireAdmin()` from `lib/auth.ts`; mutations end with `updateTag(...)`. Auth env vars are `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `AUTH_SECRET` (see `docs/CONTEXT.md`). Never print or commit them.
