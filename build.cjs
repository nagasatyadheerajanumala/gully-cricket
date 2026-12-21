const fs = require("node:fs"),
  { execFileSync } = require("node:child_process");
const local = process.argv.includes("--local");
const config = local
  ? { projectId: "demo-gully", apiKey: "demo-only", appId: "demo" }
  : require("./firebase-web.json");
if (!local && (!config.apiKey || !config.projectId || !config.appId))
  throw Error("Missing web configuration");
const dir = local ? "preview" : "dist";
fs.mkdirSync(dir, { recursive: true });
fs.cpSync("extension", dir, { recursive: true });
require("esbuild").buildSync({
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  outfile: dir + "/app.js",
  define: { CONFIG: JSON.stringify(config), LOCAL: String(local) },
});
if (!local) {
  fs.mkdirSync("docs", { recursive: true });
  for (const f of [
    "index.html",
    "app.js",
    "privacy.html",
    "style.css",
    "48.png",
  ])
    fs.copyFileSync(dir + "/" + f, "docs/" + f);
  execFileSync(
    "zip",
    ["-q", "-X", "../gully-cricket.zip", ...fs.readdirSync(dir)],
    { cwd: dir },
  );
}
