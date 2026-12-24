import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");
const PREVIEW_DIR = path.join(ROOT, ".local-preview");
const PORT = process.env.PORT || "5173";
const NO_BUILD = process.argv.includes("--no-build");
const BUILD_ONLY = process.argv.includes("--build-only");

function loadDotEnv(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    vars[match[1]] = value;
  }
  return vars;
}

function syncDir(srcName) {
  const src = path.join(ROOT, srcName);
  const dst = path.join(PREVIEW_DIR, srcName);
  if (!fs.existsSync(src)) return;
  fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(src, dst, { recursive: true });
}

function syncFile(fileName) {
  const src = path.join(ROOT, fileName);
  const dst = path.join(PREVIEW_DIR, fileName);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
  }
}

function ensureNodeModulesLink() {
  const src = path.join(ROOT, "node_modules");
  const dst = path.join(PREVIEW_DIR, "node_modules");
  if (fs.existsSync(dst)) return;
  if (process.platform === "win32") {
    const res = spawnSync("cmd", ["/c", "mklink", "/J", dst, src], {
      stdio: "inherit",
    });
    if (res.status !== 0) {
      throw new Error("Failed to link node_modules into .local-preview");
    }
  } else {
    fs.symlinkSync(src, dst, "dir");
  }
}

function prepareMirror() {
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  for (const dir of ["app", "components", "lib", "types", "public"]) {
    syncDir(dir);
  }
  for (const file of [
    "next.config.ts",
    "postcss.config.mjs",
    "package.json",
    "tsconfig.json",
    ".env.local",
  ]) {
    syncFile(file);
  }

  // Stub `cloudflare:workers` strictly for local Node execution (no workerd.exe required).
  // Production Cloudflare Workers builds use `vite.config.ts` and `cloudflare.config.ts`.
  fs.mkdirSync(path.join(PREVIEW_DIR, "lib"), { recursive: true });
  fs.writeFileSync(
    path.join(PREVIEW_DIR, "lib", "cloudflare-workers-stub.ts"),
    "export const env: Record<string, unknown> = {};\n",
    "utf8"
  );
  fs.writeFileSync(
    path.join(PREVIEW_DIR, "vite.config.ts"),
    `import path from "node:path";
import { defineConfig } from "vite";
import vinext from "vinext";

export default defineConfig({
  plugins: [vinext()],
  resolve: {
    alias: {
      "cloudflare:workers": path.resolve(import.meta.dirname, "lib/cloudflare-workers-stub.ts"),
    },
  },
});
`,
    "utf8"
  );

  ensureNodeModulesLink();
}

const envFromFile = loadDotEnv(path.join(ROOT, ".env.local"));
const childEnv = { ...process.env, ...envFromFile };
const viteBin = path.join(PREVIEW_DIR, "node_modules", "vite", "bin", "vite.js");
const vinextBin = path.join(PREVIEW_DIR, "node_modules", "vinext", "dist", "cli.js");

if (!NO_BUILD) {
  console.log("[magtan] Syncing project into .local-preview (Node runtime)...");
  prepareMirror();
  console.log("[magtan] Building production bundle with vinext...");
  const build = spawnSync(process.execPath, [viteBin, "build"], {
    cwd: PREVIEW_DIR,
    env: childEnv,
    stdio: "inherit",
  });
  if (build.status !== 0) {
    process.exit(build.status ?? 1);
  }
} else if (!fs.existsSync(path.join(PREVIEW_DIR, "dist"))) {
  console.error("[magtan] No build found in .local-preview/dist. Run `npm run dev:local` first.");
  process.exit(1);
}

if (BUILD_ONLY) {
  console.log("[magtan] Build complete.");
  process.exit(0);
}

console.log(`[magtan] Starting server at http://localhost:${PORT} (Ctrl+C to stop)...`);
const server = spawn(process.execPath, [vinextBin, "start", "--port", PORT], {
  cwd: PREVIEW_DIR,
  env: childEnv,
  stdio: "inherit",
});

process.on("SIGINT", () => server.kill("SIGINT"));
process.on("SIGTERM", () => server.kill("SIGTERM"));
server.on("exit", (code) => process.exit(code ?? 0));
