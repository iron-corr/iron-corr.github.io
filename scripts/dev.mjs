import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const BUILD_SCRIPT = path.join(ROOT, "scripts", "build.mjs");
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};

/**
 * Spawns build.mjs in a fresh Node process so edits to site.config.js,
 * templates.mjs, or markdown.mjs always take effect without restarting dev.
 */
function runFreshBuild() {
  try {
    execFileSync(process.execPath, [BUILD_SCRIPT], { cwd: ROOT, stdio: "inherit" });
  } catch (err) {
    console.error("Build failed:", err.message);
  }
}

runFreshBuild();

let rebuildTimer = null;
function scheduleRebuild(label) {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    console.log(`\nChanged: ${label} — rebuilding…`);
    runFreshBuild();
  }, 90);
}

for (const watchTarget of ["content", "src", "scripts", "site.config.js"]) {
  const full = path.join(ROOT, watchTarget);
  if (fs.existsSync(full)) {
    fs.watch(full, { recursive: true }, (_event, filename) => {
      if (filename && filename.includes("dev.mjs")) return;
      scheduleRebuild(filename || watchTarget);
    });
  }
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  let filePath = path.join(DIST_DIR, urlPath);

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }

  if (!fs.existsSync(filePath)) {
    const notFoundPath = path.join(DIST_DIR, "404.html");
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(fs.existsSync(notFoundPath) ? fs.readFileSync(notFoundPath) : "404 Not Found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Preview server running at http://127.0.0.1:${PORT}`);
});
