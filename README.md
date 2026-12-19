# foodloot-frontend

Frontend for FoodLoot, built with **Next.js 16 (App Router)**, **React 19**, **TypeScript (strict)** and **Tailwind CSS 4**. Content will come from a **Strapi** CMS.

## Getting started

Requires **Node.js 24** (see `.nvmrc`) and **pnpm 12** (the only package manager used here; `pnpm-lock.yaml` is the lockfile). The exact pnpm version is pinned in `package.json` (`packageManager`), so `corepack enable` once gives you the right one.

```bash
nvm use                      # Node 24, from .nvmrc
corepack enable              # provides the pinned pnpm
pnpm install                 # also installs the git hooks (husky)
cp .env.example .env.local   # then fill in the values
pnpm dev                     # http://localhost:3000
```

| Script                  | Purpose                                                                           |
| ----------------------- | --------------------------------------------------------------------------------- |
| `pnpm dev`           | Development server (Turbopack)                                                    |
| `pnpm build`         | Production build                                                                  |
| `pnpm start`         | Serve the production build                                                        |
| `pnpm lint`          | ESLint, zero warnings allowed (`lint:fix` to auto-fix)                            |
| `pnpm typecheck`     | Clears stale route types, regenerates them, then runs `tsc --noEmit`              |
| `pnpm test`              | Vitest in watch mode (`test:run` once, `test:cov` with coverage)                  |
| `pnpm test:e2e`      | Playwright smoke specs against a running server (`PW_BASE_URL`)                   |
| `pnpm check:budgets` | First-load JS budget per route (run after `build`)                                |
| `pnpm verify`        | Typecheck, lint, tests, build and budgets (`check` is an alias)                   |
| `pnpm prepush`       | Runs the pre-push gates once on a clean tree, so the following `git push` is quick |

## Quality gates

Ported from Fixxly-website. The same checks run locally and in CI, in the same order, so CI never reports something your laptop could have caught.

| When | What runs |
| --- | --- |
| `git commit` | ESLint `--fix` on staged files, then the Vitest tests related to them (about 1–2 s) |
| `git push` | typecheck → lint → full test suite (100% must pass) → build → bundle budgets |
| Pull request (CI) | The same, plus 80% coverage on changed lines and the Playwright E2E smoke |

**Before pushing, run `pnpm prepush`, then `git push`.** git opens the connection to GitHub before the pre-push hook runs, and minutes of checks on an idle connection can get it dropped. `prepush` records the verified tree, and the hook skips the checks when you push exactly that tree.

The hooks are a convenience, not enforcement: `git push --no-verify` skips them. Protect `main` with branch protection that requires the `ci` workflow.

**Bundle budget.** `scripts/check-budgets.mjs` fails when a route's first-load JS (gzipped) passes 180 kB, and warns at 90%. The empty scaffold is about 152 kB, almost all of it Next.js and React. If a change exceeds the budget, move work into a Server Component or `next/dynamic` before raising it, and record any increase with a dated note in the script.

## Rendering model

- **Server Components by default.** Add `"use client"` only to components that need state, effects, browser APIs or event handlers, and keep those components small and close to the leaves of the tree.
- **Server-side rendering first.** `cacheComponents` is enabled, so data fetching happens at request time unless you opt into caching. To cache, use the `"use cache"` directive together with `cacheLife` / `cacheTag` on a service function or component, or pass `cache` / `next` options through the API client.
- Under Cache Components, uncached data must be read inside a `<Suspense>` boundary (or in a cached scope), or the build fails. This lets Next.js send a static shell first and stream the dynamic content after it.

## Folder structure

For a file-by-file guide, including where new code belongs, see [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md).

```
src/
├── app/                 Routes, root layout and route-level files (App Router)
├── components/
│   ├── ui/              Generic, reusable building blocks (Button, Card, ...)
│   └── common/          App-specific shared components (Header, Footer, ...)
├── config/              Typed runtime configuration (env, site settings)
├── constants/           Shared constant values
├── hooks/               Custom React hooks (Client Components only)
├── lib/                 Framework-agnostic utilities and the HTTP/Strapi clients
├── services/            Data-access functions: the only place that calls the API
├── styles/              Global CSS (tokens live in tailwind.config.mts)
└── types/               Shared TypeScript types
```

| Path                                | Purpose                                                                                                   |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `src/app/layout.tsx`                | Root layout: `<html>`, fonts, global styles and default metadata.                                         |
| `src/app/page.tsx`                  | Home page (Server Component). Its sections will come from Strapi.                                       |
| `src/app/loading.tsx`               | Root Suspense fallback shown while server content streams.                                              |
| `src/app/not-found.tsx`             | 404 page for unmatched URLs and `notFound()` calls (marked `noindex`).                                  |
| `src/app/error.tsx`                 | Client error boundary for routes under the root layout, with `retry()` and the error digest.            |
| `src/app/global-error.tsx`          | Last-resort boundary for root-layout failures. Renders its own `<html>` and `<body>`.                   |
| `src/components/ui`                 | Presentational, design-system-level components (`Button` / `buttonVariants`, `Spinner`). No data fetching. |
| `src/components/common`             | Shared application components composed from `ui` (`PageStatus` for full-page messages).                 |
| `src/constants/routes.ts`           | Route paths (`ROUTES`), so links never hard-code URLs.                                                   |
| `src/config/env.public.ts`          | `NEXT_PUBLIC_*` values. Safe on the client because they are inlined at build time.                       |
| `src/config/env.server.ts`          | Secrets and server-only values. Guarded by `server-only`, so importing it into client code fails the build. |
| `src/config/site.ts`                | Static application settings that are not CMS content (name, canonical URL, locale).                      |
| `src/constants/api.ts`              | `API_ENDPOINTS` (every endpoint path, in one place), Strapi REST prefix, supported HTTP methods.          |
| `src/hooks`                         | Reusable client-side hooks. Files using hooks must be Client Components.                                 |
| `src/lib/api/http-client.ts`        | `createHttpClient`: axios factory with request (headers, token) and response (`ApiError`) interceptors.  |
| `src/lib/api/server-api.ts`         | `serverApi` (Strapi, with its token) and `backendApi` (Food Loot backend, with the user's access token). Server only. |
| `src/lib/api/client-api.ts`         | `clientApi`: browser calls to public endpoints; never sends the token.                                    |
| `src/lib/api/errors.ts`             | `ApiError` and the `isApiError` guard.                                                                    |
| `src/lib/strapi/media.ts`           | `getStrapiMediaUrl`: resolves relative Strapi upload URLs to absolute ones.                              |
| `src/lib/utils/cn.ts`               | `cn()`: merges class names and resolves conflicting Tailwind utilities (`clsx` + `tailwind-merge`).      |
| `src/lib/utils/query-string.ts`     | Bracket-notation query serialiser matching Strapi's `filters`, `populate`, `sort` and `pagination` syntax. |
| `src/services/strapi/strapi.service.ts` | Generic `findMany` / `findOne` / `findSingle` helpers that feature services build on.               |
| `tailwind.config.mts`               | Design tokens (colours, fonts, shadows, animations) and custom utilities.                                 |
| `src/styles/globals.css`            | Tailwind import, `@config`, and global element styles.                                                    |
| `src/types/api.ts`                  | Request option and query types for the API client.                                                       |
| `src/types/strapi.ts`               | Strapi v5 response envelope, pagination, media and error types.                                          |

Empty folders contain a `.gitkeep` until their first file is added.

## Configuration files

| File                 | Purpose                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `next.config.ts`     | Cache Components and Partial Prefetching, the Tailwind Turbopack loader, `next/image` remote pattern derived from `NEXT_PUBLIC_STRAPI_URL`, security headers, no `X-Powered-By`. |
| `tsconfig.json`      | Strict mode plus `noUncheckedIndexedAccess`, `noImplicitOverride` and `noFallthroughCasesInSwitch`; the `@/*` alias points to `src/*`. |
| `eslint.config.mjs`  | Flat config with `eslint-config-next` (Core Web Vitals and TypeScript rules).                                    |
| `.env.example`       | Template of every environment variable. Copy it to `.env.local`.                                                 |
| `.gitignore`         | Ignores build output, dependencies and every `.env*` file except `.env.example`.                                 |
| `AGENTS.md`          | Notes for AI coding agents. Maintained by `next dev`, so leave it committed.                                     |

## Environment variables

| Variable                 | Scope  | Description                                                                 |
| ------------------------ | ------ | --------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`   | Public | Canonical URL of the frontend (`metadataBase`).                             |
| `NEXT_PUBLIC_STRAPI_URL` | Public | Public Strapi origin, used for media URLs and the `next/image` allow-list.   |
| `STRAPI_API_URL`         | Server | Optional server-to-server Strapi URL. Falls back to `NEXT_PUBLIC_STRAPI_URL`. |
| `STRAPI_API_TOKEN`       | Server | Strapi API token. Never prefix it with `NEXT_PUBLIC_`.                       |

Rules:

- Read env only through `src/config/*`, never through `process.env` in components.
- `NEXT_PUBLIC_*` values are frozen at build time. Anything that must change per deployment without a rebuild belongs on the server side.

## Adding Strapi data (when integration starts)

1. Define the content type in `src/types/<domain>.ts`, extending `StrapiDocument`.
2. Create `src/services/<domain>.service.ts` that calls `findMany` / `findOne` / `findSingle` with the required `populate` / `filters`, and decide its caching (`"use cache"` + `cacheTag`, or request-time).
3. Call the service from a Server Component (page or layout) and pass plain, serialisable props down to client components.
4. For on-demand freshness, add a Strapi webhook that calls a Route Handler, which then runs `revalidateTag`.

The services layer is the only place that knows about Strapi endpoints, so components stay independent of the CMS.
