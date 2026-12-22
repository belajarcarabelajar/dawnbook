import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setPremiumRegistryForTest } from "../../functions/lib/premium";
import type { BuiltBook } from "../../scripts/builder/metadata";
import { generateSitePages } from "../../scripts/builder/template-engine";
import type { CoverManifest } from "../../scripts/covers/images";

const ROOT = join(import.meta.dir, "../..");
const DAY = 24 * 60 * 60 * 1000;

// buku-1 is the oldest, buku-12 the newest; they are passed oldest first.
const BOOKS: BuiltBook[] = Array.from({ length: 12 }, (_, i) => ({
  slug: "buku-" + (i + 1),
  title: "Judul " + (i + 1),
  author: "Penulis " + (i + 1),
  chapterCount: i + 1,
  emoji: "\u{1F9E0}",
  chapters: [],
  mtimeMs: (i + 1) * DAY,
  formattedDate: "18 Juni 2026, 14.55 WIB",
}));
BOOKS[2].title = 'Kopi & <b>"Teh"</b>';

const coversOf = (books: BuiltBook[]): CoverManifest =>
  Object.fromEntries(books.map((b) => [b.slug, { small: "/covers/" + b.slug + "-s.webp", large: "/covers/" + b.slug + "-l.webp" }]));

const decode = (s: string) =>
  s.replace(/&nbsp;/g, "\u00a0").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&");

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "wbr"]);

/** Just enough of a DOM element for the hub runtime and these assertions. */
class El {
  children: (El | string)[] = [];
  parent: El | null = null;
  style: Record<string, string> = {};
  value = "";
  onclick: ((e: unknown) => void) | null = null;
  listeners: Record<string, ((e: unknown) => void)[]> = {};
  constructor(
    readonly tag: string,
    readonly attrs: Record<string, string> = {},
  ) {}
  getAttribute = (name: string) => this.attrs[name] ?? null;
  setAttribute(name: string, value: string) {
    this.attrs[name] = value;
  }
  get hidden() {
    return "hidden" in this.attrs;
  }
  set hidden(on: boolean) {
    if (on) this.attrs.hidden = "";
    else delete this.attrs.hidden;
  }
  get classes() {
    return (this.attrs.class ?? "").split(/\s+/).filter(Boolean);
  }
  get classList() {
    return {
      toggle: (name: string, on = !this.classes.includes(name)) => {
        this.attrs.class = [...this.classes.filter((c) => c !== name), ...(on ? [name] : [])].join(" ");
      },
    };
  }
  get textContent(): string {
    return this.children.map((c) => (typeof c === "string" ? c : c.textContent)).join("");
  }
  set textContent(text: string) {
    this.children = [text];
  }
  /** Moving a node drops its focus, as in a browser. */
  static focused: El | null = null;
  static focusOptions: { preventScroll?: boolean } | undefined;
  focus(options?: { preventScroll?: boolean }) {
    El.focused = this;
    El.focusOptions = options;
  }
  appendChild(child: El) {
    if (child === El.focused || child.all.includes(El.focused as El)) El.focused = null;
    if (child.tag === "#fragment") for (const c of child.children) this.appendChild(c as El);
    else {
      if (child.parent) child.parent.children = child.parent.children.filter((c) => c !== child);
      child.parent = this;
      this.children.push(child);
    }
    return child;
  }
  addEventListener(type: string, fn: (e: unknown) => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  fire(type: string) {
    const event = { preventDefault() {}, stopPropagation() {} };
    if (type === "click") this.onclick?.(event);
    for (const fn of this.listeners[type] ?? []) fn(event);
  }
  get all(): El[] {
    return this.children.flatMap((c) => (typeof c === "string" ? [] : [c, ...c.all]));
  }
  /** Supports one compound selector: tag, .class, #id and [attr="value"]. */
  querySelectorAll(selector: string): El[] {
    const parts = selector.match(/^[\w-]+|\.[\w-]+|#[\w-]+|\[[^\]]+\]/g) ?? [];
    if (parts.join("") !== selector) throw new Error("unsupported selector " + selector);
    return this.all.filter((el) =>
      parts.every((p) => {
        if (p[0] === ".") return el.classes.includes(p.slice(1));
        if (p[0] === "#") return el.attrs.id === p.slice(1);
        if (p[0] !== "[") return el.tag === p;
        const [name, value] = p.slice(1, -1).split("=");
        return value === undefined ? name in el.attrs : el.attrs[name] === value.replace(/"/g, "");
      }),
    );
  }
  querySelector(selector: string): El | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  get = (selector: string): El => {
    const found = this.querySelectorAll(selector);
    if (found.length !== 1) throw new Error(selector + " matched " + found.length + " elements");
    return found[0];
  };
}

function parse(html: string): El {
  const root = new El("#document");
  let at = root;
  new HTMLRewriter()
    .on("*", {
      element(node) {
        const el = new El(node.tagName, Object.fromEntries([...node.attributes].map(([k, v]) => [k, decode(v)])));
        at.appendChild(el);
        if (VOID.has(el.tag) || node.selfClosing) return;
        at = el;
        node.onEndTag(() => {
          at = el.parent!;
        });
      },
      text(chunk) {
        if (chunk.text) at.children.push(decode(chunk.text));
      },
    })
    .transform(html);
  return root;
}

const slugs = (page: El) => page.querySelectorAll(".book-card").map((c) => c.attrs["data-slug"]);
const cardOf = (page: El, slug: string) => page.get('.book-card[data-slug="' + slug + '"]');
const clean = (s: string) => s.replace(/\s+/g, " ").trim();

let outDir = "";
let html = "";
let page: El;

beforeAll(async () => {
  outDir = mkdtempSync(join(tmpdir(), "dawnbook-hub-book-grid-"));
  await generateSitePages(ROOT, outDir, BOOKS, coversOf(BOOKS), {});
  html = readFileSync(join(outDir, "index.html"), "utf8");
  page = parse(html);
});

afterAll(() => {
  if (outDir) rmSync(outDir, { recursive: true, force: true });
});

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** Runs the built hub-runtime.js on the generated homepage, with the network and storage faked. */
async function runHub(serverBooks: Record<string, unknown>[], storage: Record<string, string> = {}) {
  const doc = parse(html);
  doc.get("#sort-select").value = "newest";
  const create = (tag: string) => new El(tag);
  const document = Object.assign(doc, {
    documentElement: doc.get("html"),
    getElementById: (id: string) => doc.querySelector("#" + id),
    createElement: create,
    createDocumentFragment: () => create("#fragment"),
  });
  Object.defineProperty(document, "activeElement", { get: () => El.focused });
  const window = { addEventListener() {} } as unknown as { togglePin: (e: unknown, slug: string) => void };
  const localStorage = {
    getItem: (key: string) => storage[key] ?? null,
    setItem: (key: string, value: string) => {
      storage[key] = value;
    },
  };
  const fetch = async (url: string) =>
    url.startsWith("/api/books") ? { ok: true, json: async () => ({ books: serverBooks }) } : { ok: false, json: async () => null };
  const code = readFileSync(join(outDir, "hub-scripts/hub-runtime.js"), "utf8");
  new Function("window", "document", "localStorage", "fetch", code)(window, document, localStorage, fetch);
  doc.fire("DOMContentLoaded");
  await flush();
  const set = (id: string, value: string, event: string) => {
    doc.get("#" + id).value = value;
    doc.get("#" + id).fire(event);
  };
  return {
    doc,
    storage,
    search: (text: string) => set("search-input", text, "input"),
    filter: (subject: string) => set("subject-filter", subject, "change"),
    sort: (order: string) => set("sort-select", order, "change"),
    togglePin: (slug: string, detail = 0) => window.togglePin({ detail, preventDefault() {}, stopPropagation() {} }, slug),
    visible: () => slugs(doc).filter((slug) => !cardOf(doc, slug).hidden),
  };
}

const SERVER_BOOKS = BOOKS.map((b, i) => ({
  slug: b.slug,
  view_count: i === 4 ? 900 : i,
  subject_label: i < 3 ? "Sastra" : "Psikologi",
}));
const NEWEST = BOOKS.map((b) => b.slug).reverse();

describe("homepage cover grid", () => {
  test("cards are generated newest first", () => {
    expect(slugs(page)).toEqual(BOOKS.map((b) => b.slug).reverse());
  });

  test("a card has one link, around the cover and the title", () => {
    const card = cardOf(page, "buku-7");
    const link = card.get("a");
    expect(link.attrs.href).toBe("/books/buku-7/");
    // check-seo.ts (rule R7) refuses an empty alt.
    expect(link.get("img").attrs.alt).toBe("Sampul buku " + BOOKS.find((b) => b.slug === "buku-7")!.title);
    expect(clean(link.textContent)).toBe("Judul 7");
    expect(link.get("h3").classes).toEqual(["sr-only"]);
    // The link is named by the title alone, not by the cover alt and the title.
    expect(link.attrs["aria-labelledby"]).toBe(link.get("h3").attrs.id);
    expect(link.get("h3").attrs.id).toBe("judul-buku-7");
    expect(link.querySelectorAll("button")).toEqual([]);
    expect(card.attrs["data-created-at"]).toBe(String(7 * DAY));
  });

  test("the cover offers both sizes and reserves its space", () => {
    const img = cardOf(page, "buku-7").get("img").attrs;
    expect(img.src).toBe("/covers/buku-7-s.webp");
    expect(img.srcset).toBe("/covers/buku-7-s.webp 320w, /covers/buku-7-l.webp 640w");
    expect([img.width, img.height]).toEqual(["320", "480"]);
    expect(img.sizes).toBe("(max-width: 327px) calc(100vw - 40px), (max-width: 477px) calc(50vw - 26px), 190px");
    expect(img.decoding).toBe("async");
  });

  test("covers after the first 10 load lazily", () => {
    const loading = page.querySelectorAll(".book-cover").map((img) => img.attrs.loading);
    expect(loading).toEqual([...Array(10).fill(undefined), "lazy", "lazy"]);
  });

  test("the caption shows the author, release time and chapter count", () => {
    const card = cardOf(page, "buku-7");
    expect(card.get(".book-author").textContent).toBe("Penulis 7");
    // The only ordinary space, where a line may break, is the one before the time.
    expect(card.get(".book-release").textContent).toBe("18\u00a0Juni\u00a02026, 14.55\u00a0WIB");
    expect(clean(card.get(".book-counts").children.slice(0, 2).map((c) => (typeof c === "string" ? c : c.textContent)).join(""))).toBe("7 chapters");
  });

  test("views and subject stay hidden until the server data arrives", () => {
    const card = cardOf(page, "buku-7");
    expect(card.get(".view-count-badge").hidden).toBe(true);
    expect(card.get(".subject-label-chip").hidden).toBe(true);
  });

  test("the pin button names its book and starts unpressed", () => {
    const pin = cardOf(page, "buku-7").get(".pin-toggle-btn");
    expect(pin.tag).toBe("button");
    expect(clean(pin.textContent)).toBe("Pin Judul 7");
    expect(pin.attrs["aria-pressed"]).toBe("false");
    expect(pin.attrs["data-pin"]).toBe("buku-7");
  });

  test("caption words are translated in both catalogs", () => {
    const keys = cardOf(page, "buku-7").querySelectorAll("[data-i18n]").map((el) => el.attrs["data-i18n"]);
    const catalog = (name: string) => JSON.parse(readFileSync(join(ROOT, "i18n", name + ".json"), "utf8"));
    const [en, id] = [catalog("en"), catalog("id")];
    expect(Object.fromEntries(keys.map((k) => [k, [en[k], id[k]]]))).toEqual({
      "hub.book.pin": ["Pin", "Sematkan"],
      "hub.book.chapters": ["chapters", "bab"],
      "hub.book.views": ["Views", "Dilihat"],
    });
  });

  test("a title with markup is escaped in the link and the pin name", () => {
    const card = cardOf(page, "buku-3");
    expect(card.get("h3").textContent).toBe('Kopi & <b>"Teh"</b>');
    expect(clean(card.get(".pin-toggle-btn").textContent)).toBe('Pin Kopi & <b>"Teh"</b>');
    expect(card.querySelectorAll("b")).toEqual([]);
  });

  test("the book emoji and the FREE label are gone", () => {
    expect(html).not.toContain("\u{1F9E0}");
    expect(html).not.toContain("FREE");
    expect(page.get(".book-masonry").textContent).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  test("a listed book without a cover stops the generator and names the slug", async () => {
    const covers = coversOf(BOOKS);
    delete covers["buku-7"];
    await expect(generateSitePages(ROOT, outDir, BOOKS, covers, {})).rejects.toThrow("buku-7");
  });

  test("a premium book needs no cover and is not listed", async () => {
    setPremiumRegistryForTest({ "buku-7": { products: ["prod-uji"], productUrl: "https://example.com/produk" } });
    const dir = mkdtempSync(join(tmpdir(), "dawnbook-hub-book-grid-premium-"));
    try {
      await generateSitePages(ROOT, dir, BOOKS, coversOf(BOOKS.filter((b) => b.slug !== "buku-7")), {});
      expect(slugs(parse(readFileSync(join(dir, "index.html"), "utf8")))).not.toContain("buku-7");
    } finally {
      setPremiumRegistryForTest(null);
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("hub runtime on the cover grid", () => {
  test("search matches the hidden title and leaves the card layout to the stylesheet", async () => {
    const hub = await runHub(SERVER_BOOKS);
    hub.search("JUDUL 12");
    expect(hub.visible()).toEqual(["buku-12"]);
    hub.search("");
    expect(hub.visible()).toEqual(NEWEST);
    expect(hub.doc.querySelectorAll(".book-card").map((c) => c.style.display)).toEqual(BOOKS.map(() => undefined as never));
  });

  test("the view count is written as a number next to the icon", async () => {
    const hub = await runHub(SERVER_BOOKS);
    const views = cardOf(hub.doc, "buku-5").get(".view-count-badge");
    expect(views.hidden).toBe(false);
    expect(views.get(".view-count").textContent).toBe("900");
    expect(views.querySelectorAll("svg").length).toBe(1);
  });

  test("the subject label is shown and filters the grid when clicked", async () => {
    const hub = await runHub(SERVER_BOOKS);
    const chip = cardOf(hub.doc, "buku-2").get(".subject-label-chip");
    expect([chip.hidden, chip.textContent]).toEqual([false, "Sastra"]);
    chip.fire("click");
    expect(hub.doc.get("#subject-filter").value).toBe("Sastra");
    expect(hub.visible()).toEqual(["buku-3", "buku-2", "buku-1"]);
  });

  test("a book without a subject keeps its label hidden", async () => {
    const hub = await runHub([{ slug: "buku-2", view_count: 1 }]);
    expect(cardOf(hub.doc, "buku-2").get(".subject-label-chip").hidden).toBe(true);
  });

  test("the subject filter lists each subject once and hides the others", async () => {
    const hub = await runHub(SERVER_BOOKS);
    expect(hub.doc.get("#subject-filter").querySelectorAll("option").map((o) => o.value)).toEqual(["", "Psikologi", "Sastra"]);
    hub.filter("Sastra");
    expect(hub.visible()).toEqual(["buku-3", "buku-2", "buku-1"]);
  });

  test("sorting by popularity and by age reorders the cards", async () => {
    const hub = await runHub(SERVER_BOOKS);
    expect(slugs(hub.doc)).toEqual(NEWEST);
    hub.sort("popular");
    expect(slugs(hub.doc).slice(0, 2)).toEqual(["buku-5", "buku-12"]);
    hub.sort("oldest");
    expect(slugs(hub.doc)).toEqual(BOOKS.map((b) => b.slug));
  });

  test("pinning moves the card first and is exposed as a class and aria-pressed", async () => {
    const hub = await runHub(SERVER_BOOKS);
    const card = cardOf(hub.doc, "buku-2");
    const pin = card.get(".pin-toggle-btn");
    hub.togglePin("buku-2");
    expect(slugs(hub.doc)[0]).toBe("buku-2");
    expect([card.classes.includes("is-pinned"), pin.attrs["aria-pressed"]]).toEqual([true, "true"]);
    expect([card.style, pin.style]).toEqual([{}, {}]);
    expect(JSON.parse(hub.storage.pinned_books)).toEqual(["buku-2"]);

    hub.togglePin("buku-2");
    expect(slugs(hub.doc)).toEqual(NEWEST);
    expect([card.classes.includes("is-pinned"), pin.attrs["aria-pressed"]]).toEqual([false, "false"]);
  });

  test("the pin button keeps keyboard focus after its card moves", async () => {
    const hub = await runHub(SERVER_BOOKS);
    const pin = cardOf(hub.doc, "buku-2").get(".pin-toggle-btn");
    pin.focus();
    hub.togglePin("buku-2");
    expect(slugs(hub.doc)[0]).toBe("buku-2");
    expect(El.focused === pin).toBe(true);
  });

  test("a pointer click on a pin leaves the page where it is, a key press follows the card", async () => {
    const hub = await runHub(SERVER_BOOKS);
    const pin = cardOf(hub.doc, "buku-2").get(".pin-toggle-btn");
    const scrollKept = [1, 0].map((detail) => {
      pin.focus();
      hub.togglePin("buku-2", detail);
      return El.focusOptions?.preventScroll;
    });
    expect(scrollKept).toEqual([true, false]);
  });

  test("a stored pin is applied when the page opens", async () => {
    const hub = await runHub(SERVER_BOOKS, { pinned_books: '["buku-4"]' });
    expect(slugs(hub.doc)[0]).toBe("buku-4");
    expect(cardOf(hub.doc, "buku-4").get(".pin-toggle-btn").attrs["aria-pressed"]).toBe("true");
  });
});
