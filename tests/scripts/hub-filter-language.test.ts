import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateSitePages } from "../../scripts/builder/template-engine";

const ROOT = join(import.meta.dir, "../..");
const TEXTS = {
  en: { search: "Search by title...", subjects: "All Subjects", newest: "Newest First", popular: "Most Popular", oldest: "Oldest First" },
  id: { search: "Cari judul...", subjects: "Semua Topik", newest: "Terbaru", popular: "Terpopuler", oldest: "Terlama" },
};

describe("the search box, subject filter and sort menu of the homepage", () => {
  let out: string;
  let html: string;
  beforeAll(async () => {
    out = mkdtempSync(join(tmpdir(), "hub-filter-"));
    await generateSitePages(ROOT, out, [], {});
    html = readFileSync(join(out, "index.html"), "utf8");
  });
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  /** Runs the real language script on the controls found in the page. */
  function shownIn(cookie: string) {
    const element = (tag: string) => {
      const attrs = Object.fromEntries([...tag.matchAll(/([a-z0-9-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]));
      return { attrs, textContent: "", getAttribute: (n: string) => attrs[n] ?? null, setAttribute: (n: string, v: string) => void (attrs[n] = v) };
    };
    const filters = html.slice(html.indexOf('class="book-filters"'), html.indexOf("</div>", html.indexOf('class="book-filters"')));
    const elements = [...filters.matchAll(/<(?:input|option)[^>]*>/g)].map((m) => element(m[0]));
    const catalogs = Object.fromEntries(["en", "id"].map((l) => [l, JSON.parse(readFileSync(join(ROOT, "i18n", l + ".json"), "utf8"))]));
    const document = {
      cookie,
      documentElement: {},
      addEventListener: (_: string, run: () => void) => run(),
      querySelectorAll: (selector: string) => elements.filter((e) => selector.slice(1, -1) in e.attrs),
    };
    new Function("document", "window", readFileSync(join(ROOT, "apps/hub/src/scripts/i18n-runtime.js"), "utf8"))(document, { I18N_CATALOGS: catalogs });
    const [search, subjects, newest, popular, oldest] = elements;
    return { search: search!.attrs.placeholder, subjects: subjects!.textContent, newest: newest!.textContent, popular: popular!.textContent, oldest: oldest!.textContent };
  }

  test("are in Indonesian on the Indonesian site", () => expect(shownIn("dawnbook_lang=id")).toEqual(TEXTS.id));
  test("are in English on the English site", () => expect(shownIn("dawnbook_lang=en")).toEqual(TEXTS.en));
  test("are in Indonesian without a language cookie, as a crawler sees them", () => expect(shownIn("")).toEqual(TEXTS.id));
});
