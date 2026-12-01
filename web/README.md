# megawatt.fun web app

The React app that megawatt.fun is moving to, page by page (decided 2026-12-01).

## What it is built from

- **Next.js 16** (App Router, TypeScript, Tailwind CSS v4), scaffolded with the official `create-next-app` template: https://nextjs.org/docs/app/api-reference/cli/create-next-app (MIT).
- **shadcn/ui**, set up with `shadcn init` (style `base-nova`): https://ui.shadcn.com (MIT).
- **Panelo UI** for the dashboard look: https://github.com/raycanvas-ai/paneloui (free components, MIT). Its theme, primitives and a few blocks are in `components/panelo-ui`. Panelo's blocks are finished demo dashboards with sample data, so megawatt's own pieces live in `components/mw` and are drawn the same way from Panelo's tokens.

## How it ships

megawatt.fun is served as plain files, and its server functions stay in `../api`.

```bash
npm run site      # next build, then build-site.mjs assembles ../dist
npm run preview   # serves ../dist at http://127.0.0.1:8765 with clean addresses
```

`build-site.mjs` copies the older static pages from the repo root into `../dist`, then copies this app's exported pages on top. A page rebuilt here replaces its old file of the same name.

## Pages rebuilt so far

- `/` (the field line: every Austin install as a unit on a line; reads `../data/field` at build time, and re-runs the same engine in the browser on a file a person loads)
- `/permits` (Austin permit clock, reads `../data/permit-clock.json` at build time)
- `/five` (the five earlier tools, one card each)

The field line's engine is `lib/field-core.mjs`, plain JavaScript so that `tests/field.test.cjs` and the browser run the same file.

Still served from the old files: `/markets`, `/utilities`, `/supplychain`, `/financing`, `/about`, `/contact`, `/privacy`, `/sources`, and the shelved pages.

## Known leftovers

- `public/*.svg` are sample images from the template. The workspace guard blocks deleting them, so `build-site.mjs` leaves them out of `dist`.
- On this machine `npx shadcn` fails to find npm. Run it as `node node_modules/shadcn/dist/index.js add @panelo/<item>`.
- Vercel is not switched to this build yet. That needs `buildCommand` and `outputDirectory` in `../vercel.json`, and has not been tested on Vercel.
