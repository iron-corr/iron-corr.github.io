import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildSite } from "./build.mjs";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");

function git(args, cwd = ROOT) {
  return execFileSync("git", args, { cwd, stdio: "inherit" });
}

function gitOut(args, cwd = ROOT) {
  return execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

console.log("Building production bundle…");
buildSite();

const remoteUrl = gitOut(["remote", "get-url", "origin"]);
const userName = gitOut(["config", "user.name"]) || "Site Builder";
const userEmail = gitOut(["config", "user.email"]) || "deploy@local";

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gh-pages-"));
try {
  copyDir(DIST_DIR, tmpDir);
  git(["init", "-b", "gh-pages"], tmpDir);
  git(["config", "user.name", userName], tmpDir);
  git(["config", "user.email", userEmail], tmpDir);
  git(["add", "-A"], tmpDir);
  git(["commit", "-m", `Deploy site (${new Date().toISOString().slice(0, 16)}Z)`], tmpDir);
  git(["remote", "add", "origin", remoteUrl], tmpDir);
  git(["push", "-f", "origin", "gh-pages"], tmpDir);
  console.log("\n✓ Published dist/ to branch gh-pages.");
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
