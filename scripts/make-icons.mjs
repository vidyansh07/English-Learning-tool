// Draws the app icons from the same kookaburra the app uses: node scripts/make-icons.mjs (or npm run icons).
// Run it again after a change to src/components/art/animals/Kookaburra.tsx. Rolldown comes with vitest.
import { mkdir, rm } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { rolldown } from "rolldown";
import sharp from "sharp";

const root = fileURLToPath(new URL("..", import.meta.url)), out = `${root}public/icons`, temp = `${root}node_modules/.cache/kooka-icons.mjs`;
const LAGOON = "#007c89", SUN = "#ffc62e";

/** Turns the React drawing into two SVG strings. */
async function kookaburra(mood) {
  const entry = "\0icon-entry", source = JSON.stringify(`${root}src/components/art/animals/Kookaburra.tsx`);
  const bundle = await rolldown({
    input: entry, cwd: root, platform: "node", transform: { jsx: "react-jsx" },
    plugins: [{
      name: "icon-entry",
      resolveId: (id) => (id === entry ? id : null),
      load(id) {
        if (id === entry) return `import { createElement as h } from "react"; import { renderToStaticMarkup as svg } from "react-dom/server"; import { KookaburraBody, KookaburraHead } from ${source}; export const draw = (mood) => ({ head: svg(h(KookaburraHead, { mood })), body: svg(h(KookaburraBody)) });`;
        if (id.endsWith(".module.css")) return { code: "export default {}", moduleType: "js" };
        return null;
      },
    }],
  });
  await bundle.write({ file: temp, format: "esm" });
  const { draw } = await import(pathToFileURL(temp).href);
  await rm(temp);
  return draw(mood);
}
const frame = (inside, round, colour) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1024" height="1024"><rect width="100" height="100" rx="${round}" fill="${colour}"/>${inside}</svg>`);
/** The bird in front of the sun. The body stays inside the disc, the beak sticks out. `r` is the radius of the disc. */
const big = ({ head, body }, r, round = 0) => {
  const at = `translate(50 50) scale(${(r / 57).toFixed(3)}) translate(-60 -58)`;
  return frame(`<clipPath id="sun"><circle cx="50" cy="50" r="${r}"/></clipPath><circle cx="50" cy="50" r="${r}" fill="${SUN}"/><g clip-path="url(#sun)"><g transform="${at}">${body}</g></g><g transform="${at} rotate(-5 52 78)">${head}</g>`, round, LAGOON);
};
/** For the browser tab: only the head, as large as it goes. */
const small = ({ head }) => frame(`<g transform="translate(47 53) rotate(-4) scale(.93) translate(-60 -45)">${head}</g>`, 22, SUN);
const save = (svg, size, name, flat) => { const img = sharp(svg).resize(size, size); return (flat ? img.flatten({ background: LAGOON }) : img).png({ compressionLevel: 9 }).toFile(`${out}/${name}`); };

await mkdir(out, { recursive: true });
await mkdir(`${root}node_modules/.cache`, { recursive: true });
const laughing = await kookaburra("happy");
const surprised = await kookaburra("wow");
await Promise.all([
  save(small(surprised), 32, "icon-32.png"),
  save(big(laughing, 43, 22), 192, "icon-192.png"),
  save(big(laughing, 43, 22), 512, "icon-512.png"),
  // Android may crop to a circle of 80% of the width, so everything that matters stays inside it.
  save(big(laughing, 35), 512, "maskable-512.png", true),
  save(big(laughing, 42), 180, "apple-touch-icon.png", true),
]);
console.log(`Icons written to ${out}`);
