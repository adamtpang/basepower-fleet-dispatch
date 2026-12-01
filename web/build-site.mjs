// Assembles the site Vercel serves, in ../dist. Run after `next build`: node build-site.mjs
//
// megawatt.fun is moving page by page from hand-written HTML to this React app. Until that is done the site is both:
//   1. the older static pages, data files, fonts and scripts at the repo root, copied as they are, then
//   2. this app's exported pages (web/out), copied on top, so a page that has been rebuilt here replaces its old file.
// The server functions in ../api are not touched: Vercel runs them from the repo root as before.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";

const WEB = import.meta.dirname, ROOT = join(WEB, ".."), DIST = join(ROOT, "dist"), OUT = join(WEB, "out");
// Never served: the app itself, tooling, server code, and anything that is not a web file.
const SKIP_DIRS = new Set(["web", "dist", "api", "node_modules", "scripts", "tests", "analysis", "interviews", "worktrees", "cmd", "dispatch", "ercot", "design"]);
// The few Markdown files the pages link to, the same list .vercelignore allows.
const NOTES = /^(docs\/api\.md|demo\/[^/]+\/(README|METHOD|VALIDATION|RESTARTS)\.md|vendor\/.+\.md)$/;
// Sample images that came with the Next.js template. The workspace guard blocks deleting them, so they are left out here.
const TEMPLATE_SAMPLES = new Set(["file.svg", "globe.svg", "next.svg", "vercel.svg", "window.svg"]);
const SERVE = /\.(html|css|js|mjs|json|txt|xml|ico|png|jpg|jpeg|webp|svg|gif|woff2|glb|csv|md|pdf|webmanifest)$/i;
const NEVER = /(^|\/)(package(-lock)?\.json|vercel\.json|repos\.yaml|go\.(mod|sum)|.*\.go|.*\.test\.(c?js)|PPNeueMontreal.*|CLAUDE.*|AGENTS.*|.*HANDOFF.*|.*CONTINUE_FROM.*|PROMPT_.*|SPEC_.*|STATUS\.md|POV\.md)$/i;

if (!existsSync(OUT)) throw new Error("web/out is missing. Run `next build` first.");
rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

// On a developer's machine, copy only files git tracks, so private notes lying in the folder never reach dist.
// On Vercel there is no .git, and .vercelignore has already left out everything that must not be served.
let files;
try {
  files = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 }).split("\n").filter(Boolean);
} catch {
  files = [];
  const walk = (dir, rel) => {
    for (const name of readdirSync(dir)) {
      if (name.startsWith(".")) continue;
      const r = rel ? rel + "/" + name : name;
      if (statSync(join(dir, name)).isDirectory()) { if (!(rel === "" && SKIP_DIRS.has(name))) walk(join(dir, name), r); } else files.push(r);
    }
  };
  walk(ROOT, "");
}
let old = 0;
for (const f of files) {
  const top = f.split("/")[0];
  if (f.startsWith(".") || SKIP_DIRS.has(top) || !SERVE.test(f) || NEVER.test(f)) continue;
  if (/\.md$/i.test(f) ? !NOTES.test(f) : (top === "docs" || f.includes("/sources/"))) continue; // working notes and research captures are not pages
  if (!existsSync(join(ROOT, f))) continue;
  mkdirSync(dirname(join(DIST, f)), { recursive: true });
  cpSync(join(ROOT, f), join(DIST, f));
  old++;
}
cpSync(OUT, DIST, { recursive: true, force: true, filter: (src) => !(dirname(src) === OUT && TEMPLATE_SAMPLES.has(src.slice(OUT.length + 1))) });
const pages = readdirSync(OUT).filter((n) => n.endsWith(".html")).map((n) => "/" + n.replace(/\.html$/, "").replace(/^index$/, ""));
console.log(`dist: ${old} older files, then ${pages.length} rebuilt pages on top: ${pages.join(" ")}`);
