# Deployment

Part of [GWCourses](../README.md). System overview: [architecture.md](architecture.md). The routes that need D1 at runtime are described in [src/README.md](../src/README.md#rendering-model); seeding and verifying data is in [db/README.md](../db/README.md).

The site runs on Cloudflare Workers. The root [`wrangler.jsonc`](../wrangler.jsonc) is deliberately assets-only: `@astrojs/cloudflare` emits the real, self-contained worker config after a successful build, and the production deploy command uses it.

```bash
pnpm run deploy
```

```mermaid
flowchart LR
    PUSH[Push] --> WB[Workers Builds<br/>install + pnpm build]
    WB -- main --> PROD["pnpm run deploy<br/>(production)"]
    WB -- other branch --> PREV["wrangler preview<br/>(Access-protected)"]
```

## Build settings

Production skips the automatic dependency install with the build variable `SKIP_DEPENDENCY_INSTALL=1`, then runs `pnpm install --prod --frozen-lockfile && pnpm build`. This installs only production dependencies in one pass. Workers Builds caches the pnpm store; keep build tools (`astro`, `tailwindcss`, `tsx`, `wrangler`, `@posthog/cli`) in `dependencies`. Previews still use the automatic full install and `pnpm build`.

These settings live in the dashboard (Workers & Pages, then `ntu-mods`, Settings, Builds), not in the repository:

| Setting         | Production                                            | Previews                                                  |
| --------------- | ----------------------------------------------------- | --------------------------------------------------------- |
| Build command   | `pnpm install --prod --frozen-lockfile && pnpm build` | `pnpm build`                                              |
| Deploy command  | `pnpm run deploy`                                     | n/a                                                       |
| Preview command | n/a                                                   | `npx wrangler preview --config dist/server/wrangler.json` |

Build variables on both: `CLOUDFLARE_ACCOUNT_ID` and `PUBLIC_POSTHOG_TOKEN`. Production also sets `SKIP_DEPENDENCY_INSTALL=1`, `POSTHOG_CLI_API_KEY` (a personal API key with the error tracking write and organization read scopes) and `POSTHOG_CLI_PROJECT_ID`, so error stack traces in PostHog point at real source lines ([`scripts/upload-sourcemaps.mjs`](../scripts/upload-sourcemaps.mjs)).

Before the production-only install change, measured on Workers Builds (October 2026): about 1m 40s to 3m 10s per build. The install phase takes 1 to 1m 40s depending on whether the dependency cache restores, the build itself 17 to 40s, and the deploy 9 to 47s.

## Preview deployments

Pushes to non-production branches get a preview through Cloudflare [Worker Previews](https://developers.cloudflare.com/workers/previews/) and Workers Builds ([build branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/#configure-preview-builds)). Set it up in the dashboard under Settings, Builds:

1. **Branch control:** set the production branch to `main` and tick **Enable Preview Builds**.
2. **Preview command:** use `npx wrangler preview --config dist/server/wrangler.json`, because this Worker deploys from the adapter-generated config. Any custom command must still invoke `npx wrangler preview`.
3. **Worker Previews switch:** if the Worker was connected before Worker Previews existed, complete the one-time **Set up Worker Previews** switch in the Builds settings banner. It is irreversible.
4. **Bindings and secrets:** previews do not inherit production settings. The `DB` D1 binding (the production database, which previews only read) is declared in the `previews` block of `wrangler.jsonc`, so nothing is needed in the dashboard for it. Secrets are not in config. To get the feedback form and PostHog on previews, add `RESEND_KEY` and `PUBLIC_POSTHOG_TOKEN` through the preview settings or `npx wrangler preview base-config secret put <NAME>`.
5. **Access control:** previews are served on `*.gwmods.com`, which, unlike `workers.dev` previews, gets no automatic `X-Robots-Tag: noindex`. Protect them with Cloudflare Access instead: Settings, Domains & Routes, then **Enable Cloudflare Access** on Preview URLs (previews only, not production).

IndexNow runs only from the production deploy command. Set the production deploy
command in the Cloudflare dashboard to `pnpm run deploy`. The first deployment
publishes a baseline without sending a batch. Later deployments compare against
the live baseline and submit new URLs, changed module and article content, and
sitemap removals that now redirect or return 404 or 410. Keep the preview command
as shown above.

## Secrets

Set these as Worker secrets (not in `.env`); they are read through `locals.runtime.env`.

| Name                   | Used by                                                       |
| ---------------------- | ------------------------------------------------------------- |
| `RESEND_KEY`           | `/api/feedback`, which sends the feedback email               |
| `FEEDBACK_TO`          | `/api/feedback`: the address feedback goes to (kept secret)   |
| `FEEDBACK_FROM`        | Optional sender; defaults to Resend's `onboarding@resend.dev` |
| `PUBLIC_POSTHOG_TOKEN` | PostHog, client and server-side capture                       |

`onboarding@resend.dev` only delivers to the Resend account's own address, so
`FEEDBACK_TO` must be the address the Resend account was made with, or
`FEEDBACK_FROM` must use a domain verified in Resend.

**Billing alerts.** Set up Cloudflare notifications for Workers usage and a usage-based billing threshold in the dashboard. There is no spend cap.
