// A local preview of ../dist with the same clean addresses Vercel gives it (/permits serves permits.html).
// Run after a build: node serve-dist.mjs   (PORT changes the port; the default is 8765)
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const DIST = join(import.meta.dirname, "..", "dist"), PORT = Number(process.env.PORT || 8765);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".csv": "text/csv; charset=utf-8", ".md": "text/markdown; charset=utf-8" };
// The same redirects as vercel.json.
const MOVED = { "/market": "/markets", "/pitch": "/utilities", "/supply": "/supplychain", "/finance": "/financing", "/notes/expansion-map": "/markets" };

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/\/+$/, "") || "/";
  if (MOVED[path]) { res.writeHead(301, { Location: MOVED[path] }); return res.end(); }
  if (path.startsWith("/api/")) { // the server functions run on Vercel, not here
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ enabled: false, note: "server functions do not run in the local preview" }));
  }
  const base = normalize(join(DIST, path));
  if (!base.startsWith(DIST)) { res.writeHead(403); return res.end(); }
  const file = [base, base + ".html", join(base, "index.html")].find((f) => existsSync(f) && statSync(f).isFile());
  if (!file) {
    res.writeHead(404, { "Content-Type": TYPES[".html"] });
    return res.end(existsSync(join(DIST, "404.html")) ? readFileSync(join(DIST, "404.html")) : "Not found");
  }
  res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
}).listen(PORT, "127.0.0.1", () => console.log(`megawatt.fun preview of dist: http://127.0.0.1:${PORT}`));
