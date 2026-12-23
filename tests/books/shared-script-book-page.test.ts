import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";

const SCRIPT = readFileSync(join(import.meta.dir, "../../books/shared-script.js"), "utf-8");
const chapter = (n: number) => "/books/b/content/0" + n + "_bab";

/** The parts of the cover block (scripts/builder/book-info.ts) that the script changes. */
function coverBlock() {
  const text = (value: string) => ({ textContent: value, innerHTML: value });
  const rows = [1, 2, 3].map((n) => {
    const link = { pathname: chapter(n), textContent: "Judul " + n };
    const minutes = text("4 mnt");
    const classes = new Set<string>();
    return {
      minutes,
      classes,
      classList: { toggle: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)) },
      querySelector: (selector: string) => (selector === "a" ? link : minutes),
    };
  });
  const parts: Record<string, any> = {
    ".dawnbook-buku-lanjut-teks": text("Mulai dari bab 1,"),
    ".dawnbook-buku-lanjut strong": text("Judul 1"),
    ".dawnbook-buku-lanjut-ket": text("4 menit, bisa dibaca tanpa akun"),
    ".dawnbook-buku-tombol": { ...text("Mulai baca"), href: chapter(1) },
  };
  return { rows, parts, querySelectorAll: () => rows, querySelector: (selector: string) => parts[selector] ?? null };
}

const shown = (block: ReturnType<typeof coverBlock>) => ({
  text: Object.values(block.parts).map((part) => part.textContent),
  href: block.parts[".dawnbook-buku-tombol"].href,
  done: block.rows.map((row) => row.minutes.innerHTML.includes('aria-label="Selesai"')),
  current: block.rows.findIndex((row) => row.classes.has("dawnbook-buku-kini")) + 1,
});

const UNTOUCHED = {
  text: ["Mulai dari bab 1,", "Judul 1", "4 menit, bisa dibaca tanpa akun", "Mulai baca"],
  href: chapter(1),
  done: [false, false, false],
  current: 0,
};

describe("book main page and the saved reading place", () => {
  const originalFetch = global.fetch;
  let posts: any[];
  let win: any;

  beforeEach(() => {
    posts = [];
  });

  afterEach(() => {
    global.fetch = originalFetch;
    for (const name of ["window", "document", "sessionStorage"]) delete (global as any)[name];
  });

  async function open(progress: { status?: number; path?: string | null; completed_paths?: string[] }, options: { block?: ReturnType<typeof coverBlock> | null; referrer?: string } = {}) {
    const block = options.block === undefined ? coverBlock() : options.block;
    const element = () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {}, setAttribute() {} });
    const storage = new Map<string, string>();
    const listeners: Record<string, ((event: any) => void)[]> = {};
    const doc = {
      referrer: options.referrer ?? "https://example.com/",
      head: element(),
      body: element(),
      documentElement: element(),
      querySelector: (selector: string) => (selector === ".dawnbook-buku" ? block : selector === ".sidebar a" ? { pathname: chapter(1) } : null),
      querySelectorAll: () => [],
      createElement: element,
      addEventListener() {},
    };
    win = {
      location: { pathname: "/books/b/", href: "https://example.com/books/b/", search: "", replace: mock() },
      document: doc,
      addEventListener: (name: string, run: (event: any) => void) => (listeners[name] ??= []).push(run),
    };
    Object.assign(global, { window: win, document: doc, sessionStorage: { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) } });
    global.fetch = mock(async (url: string, init?: RequestInit) => {
      if (url.includes("/api/auth/me")) return Response.json({ id: "u" });
      if (url.includes("/api/progress") && init?.method === "POST") {
        posts.push(JSON.parse(String(init.body)));
        return Response.json({ success: true, completed_paths: [] });
      }
      if (url.includes("/api/progress")) return Response.json(progress, { status: progress.status ?? 200 });
      return Response.json({});
    }) as unknown as typeof fetch;
    Function(SCRIPT)();
    await Bun.sleep(10);
    return { block: block!, listeners };
  }

  test("stays on the page and offers the last chapter read", async () => {
    const { block } = await open({ path: chapter(2) + ".html", completed_paths: [chapter(1) + ".html"] });
    expect(win.location.replace).not.toHaveBeenCalled();
    expect(shown(block)).toEqual({
      text: ["Terakhir kamu baca bab 2,", "Judul 2", "1 dari 3 bab selesai", "Lanjut baca"],
      href: chapter(2),
      done: [true, false, false],
      current: 2,
    });
  });

  test("offers the next chapter when the last one read is finished", async () => {
    const { block } = await open({ path: chapter(1), completed_paths: [chapter(1)] });
    expect(shown(block)).toEqual({
      text: ["Berikutnya bab 2,", "Judul 2", "1 dari 3 bab selesai", "Lanjut baca"],
      href: chapter(2),
      done: [true, false, false],
      current: 2,
    });
  });

  test("offers the last chapter again when the whole book is finished", async () => {
    const all = [1, 2, 3].map((n) => chapter(n) + ".html");
    const { block } = await open({ path: all[2], completed_paths: all });
    expect(shown(block)).toEqual({
      text: ["Terakhir kamu baca bab 3,", "Judul 3", "3 dari 3 bab selesai", "Lanjut baca"],
      href: chapter(3),
      done: [true, true, true],
      current: 3,
    });
  });

  test.each([
    ["without saved progress", { path: null, completed_paths: [] }],
    ["when signed out", { status: 401 }],
    ["when the saved place is the page itself", { path: "/books/b/", completed_paths: [] }],
    ["when the saved chapter no longer exists", { path: "/books/b/content/09_hilang.html", completed_paths: [] }],
  ])("keeps the start button %s", async (_name, progress) => {
    const { block } = await open(progress);
    expect(win.location.replace).not.toHaveBeenCalled();
    expect(shown(block)).toEqual(UNTOUCHED);
  });

  test("shows the saved place after a visit from a chapter of the same book", async () => {
    const { block } = await open({ path: chapter(3), completed_paths: [] }, { referrer: "https://example.com" + chapter(3) });
    expect(shown(block).href).toBe(chapter(3));
  });

  test("updates the place when the browser restores the page from its cache", async () => {
    const progress = { path: chapter(2), completed_paths: [] };
    const { block, listeners } = await open(progress);
    progress.path = chapter(3);
    for (const run of listeners.pageshow) run({ persisted: true });
    await Bun.sleep(10);
    expect(shown(block)).toMatchObject({ href: chapter(3), current: 3 });
  });

  test("finishing the page counts as chapter 1 and keeps the saved place", async () => {
    await open({ path: chapter(3), completed_paths: [] });
    win.saveProgress(true);
    expect(posts).toEqual([{ bookSlug: "b", path: chapter(3) + ".html", completed_path: chapter(1) + ".html" }]);
  });

  test("finishing the page as a new reader saves chapter 1", async () => {
    await open({ path: null, completed_paths: [] });
    expect(win.checkpointHandled).toBe(true);
    win.saveProgress(true);
    expect(posts).toEqual([{ bookSlug: "b", path: chapter(1) + ".html", completed_path: chapter(1) + ".html" }]);
  });

  test("saves nothing when the saved place could not be read", async () => {
    await open({ status: 500 });
    expect(win.checkpointHandled).toBe(false);
  });

  test("a page without the cover block (premium) still opens the last chapter", async () => {
    await open({ path: chapter(2), completed_paths: [] }, { block: null });
    expect(win.location.replace).toHaveBeenCalledWith(chapter(2) + ".html?redirected=true");
  });

  test("a page without the cover block keeps the saved place after a visit from a chapter", async () => {
    await open({ path: chapter(2), completed_paths: [] }, { block: null, referrer: "https://example.com" + chapter(2) });
    expect(win.location.replace).not.toHaveBeenCalled();
    win.saveProgress(true);
    expect(posts[0].path).toBe(chapter(2) + ".html");
  });
});
