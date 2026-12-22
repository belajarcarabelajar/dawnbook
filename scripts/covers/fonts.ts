/** The typefaces a front cover may use (docs/rules/covers.md). All are SIL OFL 1.1, listed in THIRD-PARTY-NOTICES.md. */
import { readFileSync } from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const FAMILIES: Record<string, string[]> = {
  anton: ["400"],
  archivo: ["400", "500", "600", "700", "800", "900"],
  "archivo-black": ["400"],
  "bricolage-grotesque": ["400", "600", "700", "800"],
  "caveat-brush": ["400"],
  "cormorant-garamond": ["500", "500i", "600", "600i", "700", "700i"],
  "dela-gothic-one": ["400"],
  "dm-sans": ["400", "500", "600", "700", "800"],
  "dm-serif-display": ["400", "400i"],
  fraunces: ["400", "400i", "600", "600i", "700", "900", "900i"],
  gabarito: ["400", "600", "700", "800", "900"],
  "ibm-plex-mono": ["400", "500", "600", "700"],
  "ibm-plex-sans-condensed": ["400", "500", "600", "700"],
  marcellus: ["400"],
  newsreader: ["400", "400i", "500", "600", "600i", "700", "800"],
  "shantell-sans": ["400", "500", "600", "700", "800"],
  "young-serif": ["400"],
};

/** Font ids as a cover writes them: family, weight, and "i" for italic ("fraunces-600i"). */
export const COVER_FONTS: string[] = Object.entries(FAMILIES).flatMap(([family, cuts]) => cuts.map((cut) => family + "-" + cut));

const PACKAGES = path.resolve(import.meta.dir, "..", "..", "node_modules", "@fontsource");
const cache = new Map<string, opentype.Font>();

export function loadCoverFont(id: string): opentype.Font {
  const cached = cache.get(id);
  if (cached) return cached;
  if (!COVER_FONTS.includes(id)) throw new Error('font "' + id + '" is not in the cover font list (scripts/covers/fonts.ts)');
  const cut = id.slice(id.lastIndexOf("-") + 1);
  const family = id.slice(0, id.lastIndexOf("-"));
  const style = cut.endsWith("i") ? "italic" : "normal";
  const file = path.join(PACKAGES, family, "files", [family, "latin", parseInt(cut, 10), style].join("-") + ".woff");
  const buf = readFileSync(file);
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  cache.set(id, font);
  return font;
}
