@AGENTS.md

# foodloot-frontend

Next.js 16 (App Router, Cache Components) + React 19 + TypeScript (strict) + Tailwind 4. Content comes from Strapi. Folder guide: [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md).

## Package manager

**pnpm only, Node 24 only.** The lockfile is `pnpm-lock.yaml`; `package.json` pins `"packageManager": "pnpm@12.21.0"` and `engines` requires Node 24 (`.nvmrc`). Never run `npm install`, `yarn` or `npx`, and never commit another lockfile. Run binaries with `pnpm exec <bin>`; add packages with `pnpm add [-D] <pkg>`.

pnpm does not hoist undeclared packages: if code or a config imports a package, it must be in `package.json` even when another dependency already brings it in. pnpm also blocks dependency install scripts by default; approve one only when a package genuinely needs it (`pnpm approve-builds`).

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Dev server |
| `pnpm typecheck` | Clears stale `.next/types`, regenerates route types, runs `tsc` |
| `pnpm lint` | ESLint, zero warnings allowed |
| `pnpm test` / `pnpm test:run` | Vitest in watch mode / once |
| `pnpm test:cov` | Vitest with coverage (lcov, used by CI's changed-line gate) |
| `pnpm test:e2e` | Playwright smoke specs against a running server (`PW_BASE_URL`, default `http://localhost:3000`) |
| `pnpm build` | Production build |
| `pnpm check:budgets` | First-load JS budget per route (needs a build) |
| `pnpm verify` | typecheck → lint → tests → build → budgets |
| `pnpm prepush` | Runs the pre-push gates on a clean tree and stamps it, so `git push` then skips them |

## Quality gates (ported from Fixxly-website)

These run locally and in CI **in the same order**. If you change one place, change the others: `.githooks/verified-push.sh`, `.github/workflows/ci.yml`, `package.json` `verify`.

- **pre-commit** (`.husky/pre-commit`): ESLint `--fix` on staged files, then Vitest tests related to the staged files.
- **pre-push** (`.husky/pre-push` → `.githooks/verified-push.sh`): typecheck → lint → full test suite (100% must pass, `.githooks/test-gate.sh` + `.test-gate.conf`) → build → bundle budgets. Skipped when `pnpm prepush` already verified the identical tree.
- **CI** (`.github/workflows/ci.yml`): the same gates, plus 80% coverage on changed lines (`diff-cover` against `origin/main`) and the Playwright E2E smoke.

Rules for agents:

- Never bypass a gate: no `--no-verify`, no `core.hooksPath` overrides, no skipping tests to get green. Fix the code.
- Never lower `.test-gate.conf`'s `THRESHOLD`, add lint warnings, or raise the budget to make a change pass.
- **Bundle budget** (`scripts/check-budgets.mjs`, 180 kB gzipped first-load JS per route; the empty scaffold is ~152 kB): if a change exceeds it, move work to a Server Component or `next/dynamic` first. Raising it needs a dated note in that file with the measurement and reason. When adding an important route, add its key (e.g. `/product/[slug]/page`) to `ROUTES`.
- `tsconfig.json` sets `"types": ["node"]` on purpose: `diff-cover` installs a stub `@types/minimatch` that otherwise breaks `tsc` on a clean install. Add a global types package there only if it is really needed.

## Architecture rules (enforced by ESLint)

Dependency flow, from [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md):

```
app  →  components  →  lib/utils, lib/api/client-api  →  config (public env)
 │
 └──→  services  →  lib/api/server-api  →  config (env)
```

- `src/app` is the composition root and may import any layer.
- `src/components` and `src/hooks` never import `@/services/*`, `@/lib/api/*` (except `@/lib/api/client-api`) or `@/config/env.server` (value imports; `import type` is fine). Prefer data as props from a Server Component that called a service; use `clientApi` only for calls that must happen in the browser.
- HTTP goes through axios, never `fetch` or `axios` directly. Server side (`src/lib/api/server-api.ts`, server-only): `serverApi` for Strapi (sends the Strapi token) and `backendApi` for the Food Loot backend (`API_BASE_URL`; sends the user's access token from the session cookie and unwraps the `{ success, data }` envelope). Browser side: `clientApi` (`src/lib/api/client-api.ts`, public Strapi endpoints only). All come from `createHttpClient` (`src/lib/api/http-client.ts`), whose interceptors add headers and turn every failure into `ApiError` (`status`, `kind`, backend `code`, `retryAfterSeconds`).
- Auth: tokens live only in the httpOnly cookies `fl_access` / `fl_refresh` (`src/lib/auth/session-cookies.ts`), set by `verifyOtpAction` and cleared by `logoutAction`. `src/proxy.ts` refreshes an expired access token before a page renders and ends a session the backend rejected by setting the `fl_session_expired` marker (client actions do the same through `expireSessionAction`). `/` is the only app page: `src/app/page.tsx` renders the logged-out screen while that marker is set, the signed-in app (`src/app/signed-in-app.tsx`, opening on Home) when there are session cookies, the landing page otherwise. Refresh tokens rotate and reusing one revokes the session, so always refresh through `refreshSession()` (deduplicated) and keep router prefetches out of the proxy matcher.
- Every endpoint path is listed in `API_ENDPOINTS` (`src/constants/api.ts`). Add new endpoints there; never write a path inline.
- `src/lib` never imports `components`, `hooks`, `services` or `app`.
- `process.env` is read only in `src/config/env.public.ts` and `src/config/env.server.ts` (plus root config files and `scripts/`). Add new variables there and to `.env.example`.
- No `any`. Prefix deliberately unused bindings with `_`.

## Testing conventions

- Unit tests sit next to the module: `foo.ts` → `foo.test.ts`. Vitest picks up `src/**/*.test.{ts,tsx}` only.
- Playwright specs live in `tests/e2e/*.spec.ts`; keep them out of `src/`.
- The network is MSW (`tests/msw/server.ts`) and unhandled requests fail the test (`onUnhandledFrame: "error"`, MSW 3). Declare each Strapi response a test needs with `server.use(...)`.
- Server modules (anything importing `server-only`) need `// @vitest-environment node` at the top of the test; `server-only` is stubbed under Vitest.
- Test behaviour a user or caller can observe, not implementation details. Every new module ships with tests: the pre-push gate blocks on failures, and CI blocks PRs under 80% coverage on changed lines.
