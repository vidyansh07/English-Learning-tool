// After "next build": list the build files the service worker should save for offline use.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const dist = process.env.NEXT_DIST_DIR || ".next", root = join(dist, "static");
const files = readdirSync(root, { recursive: true }).map(String).filter((f) => /\.(js|css|woff2)$/.test(f) && statSync(join(root, f)).isFile());
const kb = Math.round(files.reduce((s, f) => s + statSync(join(root, f)).size, 0) / 1024);
writeFileSync("public/precache.json", JSON.stringify({ id: readFileSync(join(dist, "BUILD_ID"), "utf8").trim(), files: files.map((f) => `/_next/static/${f.replaceAll("\\", "/")}`).sort() }));
console.log(`precache: ${files.length} files, ${kb} KB before compression`);
