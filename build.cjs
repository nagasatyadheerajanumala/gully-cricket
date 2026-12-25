const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const production = process.argv.includes("--production");
if (production && process.argv.includes("--local"))
  throw Error("Choose one build target");
let config = { projectId: "demo-gully", apiKey: "demo-only", appId: "demo" };
if (production) {
  const file = process.env.GULLY_WEB_CONFIG || "firebase-web.json";
  if (!fs.existsSync(file))
    throw Error(
      "Supply a Firebase Web configuration as described in SECURITY.md",
    );
  const input = JSON.parse(fs.readFileSync(file, "utf8"));
  if (
    !input ||
    typeof input !== "object" ||
    Object.keys(input).some((k) => !Object.hasOwn(config, k)) ||
    Object.keys(config).some(
      (k) =>
        typeof input[k] !== "string" ||
        !input[k].trim() ||
        input[k].startsWith("REPLACE_"),
    )
  )
    throw Error(
      "Expected only projectId, apiKey and appId for a Firebase Web app",
    );
  config = input;
}
const dir = production ? "dist" : "preview";
const website = [
  "lab.html",
  "lab.js",
  "index.html",
  "style.css",
  "privacy.html",
  "48.png",
  "app.js",
];
const files = [
  ...website,
  "16.png",
  "128.png",
  "manifest.json",
  "panel.css",
  "worker.js",
  "youtube.js",
];
fs.mkdirSync(dir, { recursive: true });
for (const name of files) {
  if (!["app.js", "lab.js"].includes(name))
    fs.copyFileSync(path.join("extension", name), path.join(dir, name));
}
require("esbuild").buildSync({
  entryPoints: { app: "src/main.js", lab: "src/lab.js" },
  bundle: true,
  minify: true,
  outdir: dir,
  define: { CONFIG: JSON.stringify(config), LOCAL: String(!production) },
});
if (production) {
  // Always start a fresh archive. Updating an older ZIP could retain removed files.
  const archive = path.resolve("gully-cricket.zip");
  const temp = fs.mkdtempSync(path.resolve(".package-"));
  try {
    const next = path.join(temp, "extension.zip");
    execFileSync("zip", ["-q", "-X", next, ...files], { cwd: dir });
    fs.renameSync(next, archive);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
  fs.mkdirSync("web-build", { recursive: true });
  for (const name of website)
    fs.copyFileSync(path.join(dir, name), path.join("web-build", name));
}
