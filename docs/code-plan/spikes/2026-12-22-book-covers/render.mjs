// Prototype (spike 2026-12-22-book-covers). Question: can hand-composed SVG covers with real <text> slots,
// outlined by opentype.js and rasterised by resvg, give varied, legible covers without a browser?
import fs from "node:fs"; import path from "node:path"; import opentype from "opentype.js"; import { Resvg } from "@resvg/resvg-js";
const cache = {}; const here = import.meta.dir;
function font(id) { if (cache[id]) return cache[id]; const m = id.match(/^(.*)-(\d+)(i?)$/);
  const f = path.join(here, "node_modules/@fontsource", m[1], "files", m[1] + "-latin-" + m[2] + (m[3] ? "-italic" : "-normal") + ".woff");
  const b = fs.readFileSync(f); return (cache[id] = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); }
const dec = (s) => s.replace(/&amp;/g, "&");
function run(f, s, size, ls) { const gs = f.stringToGlyphs(s); let x = 0; const k = size / f.unitsPerEm; const out = [];
  gs.forEach((g, i) => { out.push([g, x]); x += g.advanceWidth * k + ls; if (gs[i + 1]) x += f.getKerningValue(g, gs[i + 1]) * k; }); return { out, w: x - ls }; }
function outline(name, svg) { return svg.replace(/<text ([^>]*)>([^<]*)<\/text>/g, (_, a, raw) => {
  const at = Object.fromEntries([...a.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]])); const s = dec(raw);
  const f = font(at.f); let size = +at.s; let ls = +(at.ls || 0); let r = run(f, s, size, ls); const max = +(at.w || 0);
  if (max && (r.w > max || at.fill100)) { const k = max / r.w; size *= k; ls *= k; r = run(f, s, size, ls); }
  const x0 = +at.x - (at.a === "m" ? r.w / 2 : at.a === "r" ? r.w : 0); const y = +at.y;
  if (!at.tf && (x0 < 30 || x0 + r.w > 970)) console.log("EDGE", name, JSON.stringify(s), Math.round(x0), Math.round(x0 + r.w));
  const d = r.out.map(([g, x]) => g.getPath(x0 + x, y, size).toPathData(1)).join("");
  return "<path d=\"" + d + "\" fill=\"" + at.fill + "\"" + (at.tf ? " transform=\"" + at.tf + "\"" : "") + (at.o ? " opacity=\"" + at.o + "\"" : "") + (at.st ? " stroke=\"" + at.st + "\" stroke-width=\"" + at.sw + "\" stroke-linejoin=\"round\" paint-order=\"stroke\"" : "") + "/>"; }); }
fs.mkdirSync(path.join(here, "out"), { recursive: true });
for (const file of fs.readdirSync(path.join(here, "src")).filter((f) => f.endsWith(".svg"))) { const n = file.slice(0, -4);
  try { const svg = outline(n, fs.readFileSync(path.join(here, "src", file), "utf8"));
    fs.writeFileSync(path.join(here, "out", n + ".svg"), svg);
    fs.writeFileSync(path.join(here, "out", n + ".png"), new Resvg(svg, { fitTo: { mode: "width", value: 1000 }, font: { loadSystemFonts: false } }).render().asPng());
  } catch (e) { console.log("FAIL", n, e.message); } }