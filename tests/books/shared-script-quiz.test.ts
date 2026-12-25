import { expect, test, describe, mock, afterEach } from "bun:test";
import { readFileSync } from "fs";
import { join } from "path";

// A small DOM stand-in: enough tree, attribute and event behaviour for the quiz IIFE,
// in the mock-window style of shared-script.test.ts (no DOM library is installed).
class FakeNode {
  nodeType: number;
  tagName: string;
  data = "";
  children: FakeNode[] = [];
  parent: FakeNode | null = null;
  attrs: Record<string, string> = {};
  listeners: Record<string, Array<(e: any) => void>> = {};
  checked = false;
  style: Record<string, string> = {};
  private classes = new Set<string>();
  classList = {
    add: (...c: string[]) => c.forEach((x) => this.classes.add(x)),
    remove: (...c: string[]) => c.forEach((x) => this.classes.delete(x)),
    contains: (c: string) => this.classes.has(c),
    toggle: (c: string, force?: boolean) => {
      const on = force === undefined ? !this.classes.has(c) : force;
      if (on) this.classes.add(c);
      else this.classes.delete(c);
      return on;
    },
  };

  constructor(tag: string, nodeType = 1) {
    this.tagName = tag.toUpperCase();
    this.nodeType = nodeType;
  }

  get className() {
    return [...this.classes].join(" ");
  }
  set className(v: string) {
    this.classes = new Set(String(v).split(/\s+/).filter(Boolean));
  }
  get textContent(): string {
    if (this.nodeType === 3) return this.data;
    return this.children.map((c) => c.textContent).join("");
  }
  set textContent(v: string) {
    this.children = [];
    if (v) this.appendChild(makeText(String(v)));
  }
  get type() { return this.attrs.type ?? ""; }
  set type(v: string) { this.attrs.type = v; }
  get name() { return this.attrs.name ?? ""; }
  set name(v: string) { this.attrs.name = v; }
  get value() { return this.attrs.value ?? ""; }
  set value(v: string) { this.attrs.value = v; }
  get href() { return this.attrs.href ?? ""; }
  set href(v: string) { this.attrs.href = v; }
  get id() { return this.attrs.id ?? ""; }
  set id(v: string) { this.attrs.id = v; }
  get hidden() { return "hidden" in this.attrs; }
  set hidden(v: boolean) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; }
  get disabled() { return "disabled" in this.attrs; }
  set disabled(v: boolean) { if (v) this.attrs.disabled = ""; else delete this.attrs.disabled; }

  setAttribute(k: string, v: string) {
    if (k === "class") this.className = v;
    else this.attrs[k] = String(v);
  }
  getAttribute(k: string) {
    if (k === "class") return this.className;
    return k in this.attrs ? this.attrs[k] : null;
  }
  removeAttribute(k: string) {
    delete this.attrs[k];
  }
  appendChild(c: FakeNode) {
    if (c.parent) c.parent.children = c.parent.children.filter((x) => x !== c);
    c.parent = this;
    this.children.push(c);
    return c;
  }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this);
    this.parent = null;
  }
  get nextElementSibling(): FakeNode | null {
    if (!this.parent) return null;
    const sibs = this.parent.children.filter((c) => c.nodeType === 1);
    return sibs[sibs.indexOf(this) + 1] ?? null;
  }
  addEventListener(type: string, fn: (e: any) => void) {
    (this.listeners[type] ||= []).push(fn);
  }
  removeEventListener() {}
  focus() {
    const doc = (global as any).document;
    if (doc) doc.activeElement = this;
  }
  click() {
    if (this.disabled) return;
    const e = { type: "click", target: this, preventDefault() {} };
    (this.listeners.click || []).forEach((fn) => fn(e));
  }
  matches(selector: string): boolean {
    return selector.split(",").some((part) => matchSimple(this, part.trim()));
  }
  querySelectorAll(selector: string): FakeNode[] {
    const out: FakeNode[] = [];
    const walk = (n: FakeNode) => {
      for (const c of n.children) {
        if (c.nodeType === 1 && c.matches(selector)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(selector: string): FakeNode | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  closest(selector: string): FakeNode | null {
    let n: FakeNode | null = this;
    while (n) {
      if (n.nodeType === 1 && n.matches(selector)) return n;
      n = n.parent;
    }
    return null;
  }
}

function makeText(s: string) {
  const t = new FakeNode("#text", 3);
  t.data = s;
  return t;
}

// Supports "tag", ".class", "tag.class.class"; anything with attributes, pseudo-classes or
// descendant combinators matches nothing, which is what the other IIFEs expect on this page.
function matchSimple(n: FakeNode, sel: string) {
  if (!sel || /[\[\]: >~+]/.test(sel)) return false;
  const [tag, ...classes] = sel.split(".");
  if (tag && n.tagName !== tag.toUpperCase()) return false;
  return classes.every((c) => n.classList.contains(c));
}

const BOOK = "human-capital-theory";
const KEY = "content/02_investasi.html";
const CHAPTER_PATH = "/books/" + BOOK + "/" + KEY;

const QUESTIONS = [
  {
    question: "Apa inti teori modal manusia?",
    options: ["Mesin", "Pendidikan sebagai investasi", "Tanah", "Utang"],
    answer_index: 1,
    explanation: "Pendidikan dianggap investasi yang menaikkan produktivitas.",
  },
  {
    question: "Siapa yang mempopulerkan istilah modal manusia?",
    options: ["Keynes", "Marx", "Becker", "Smith"],
    answer_index: 2,
    explanation: "Gary Becker menulis buku Human Capital pada 1964.",
  },
  {
    question: "Biaya peluang sekolah berupa apa?",
    options: ["Gaji yang tidak diterima", "Pajak", "Bunga", "Sewa"],
    answer_index: 0,
    explanation: "Selama sekolah, orang melepas penghasilan dari bekerja.",
  },
];

type Route = { status: number; body: unknown };

describe("Shared script chapter quiz", () => {
  const scriptContent = readFileSync(join(import.meta.dir, "../../books/shared-script.js"), "utf-8");
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    delete (global as any).window;
    delete (global as any).document;
    delete (global as any).sessionStorage;
  });

  function setup(opts: { withBlock?: boolean; get?: Route; post?: Route; getGate?: Promise<void> } = {}) {
    const withBlock = opts.withBlock ?? true;
    const body = new FakeNode("body");
    const main = body.appendChild(new FakeNode("main"));
    const para = main.appendChild(new FakeNode("p"));
    para.textContent = "Isi bab.";
    let section: FakeNode | null = null;
    if (withBlock) {
      section = main.appendChild(new FakeNode("section"));
      section.className = "dawnbook-kuis";
      section.setAttribute("data-kuis-key", KEY);
      section.setAttribute("data-kuis-book", BOOK);
      section.setAttribute("aria-label", "Kuis bab");
      const data = main.appendChild(new FakeNode("script"));
      data.setAttribute("type", "application/json");
      data.className = "dawnbook-kuis-data";
      data.textContent = JSON.stringify({ book: BOOK, key: KEY, questions: QUESTIONS });
    }

    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const getRoute = opts.get ?? { status: 401, body: { error: "Unauthorized" } };
    const postRoute = opts.post ?? { status: 401, body: { error: "Unauthorized" } };
    global.fetch = mock(async (input: any, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.startsWith("/api/quiz")) {
        const isPost = init?.method === "POST";
        const route = isPost ? postRoute : getRoute;
        if (!isPost && opts.getGate) await opts.getGate;
        return new Response(JSON.stringify(route.body), {
          status: route.status,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/api/auth/me")) return new Response(JSON.stringify({ id: "user_1" }));
      return new Response(JSON.stringify({ completed_paths: [] }));
    }) as unknown as typeof fetch;

    const head = new FakeNode("head");
    const documentElement = new FakeNode("html");
    const storage = new Map<string, string>();
    const mockDoc: any = {
      readyState: "complete",
      activeElement: null,
      referrer: "",
      head,
      body,
      documentElement,
      createElement: (tag: string) => new FakeNode(tag),
      createTextNode: (s: string) => makeText(s),
      querySelector: (sel: string) => body.querySelector(sel),
      querySelectorAll: (sel: string) => body.querySelectorAll(sel),
      getElementById: () => null,
      addEventListener: mock(),
    };
    const mockWin: any = {
      location: {
        pathname: "/books/" + BOOK + "/content/02_investasi",
        href: "https://example.com/books/" + BOOK + "/content/02_investasi",
        search: "",
        replace: mock(),
      },
      sessionStorage: {
        getItem: (k: string) => storage.get(k) ?? null,
        setItem: (k: string, v: string) => storage.set(k, v),
      },
      document: mockDoc,
      addEventListener: mock(),
      pageYOffset: 0,
    };
    (global as any).window = mockWin;
    (global as any).document = mockDoc;
    (global as any).sessionStorage = mockWin.sessionStorage;
    return { body, section, calls };
  }

  async function run(opts: Parameters<typeof setup>[0] = {}) {
    const ctx = setup(opts);
    Function(scriptContent)();
    await new Promise((r) => setTimeout(r, 10));
    return ctx;
  }

  const flush = () => new Promise((r) => setTimeout(r, 10));
  const quizCalls = (calls: Array<{ url: string; init?: RequestInit }>) => calls.filter((c) => c.url.startsWith("/api/quiz"));
  function button(section: FakeNode, label: string) {
    const b = section.querySelectorAll("button").find((x) => x.textContent.trim() === label);
    expect(b).toBeDefined();
    return b!;
  }
  function choose(section: FakeNode, questionIndex: number, optionIndex: number) {
    const fs = section.querySelectorAll("fieldset")[questionIndex];
    fs.querySelectorAll("input")[optionIndex].checked = true;
  }

  test("renders one fieldset per question with a legend and four labelled radios", async () => {
    const { section } = await run();
    const fieldsets = section!.querySelectorAll("fieldset");
    expect(fieldsets.length).toBe(3);
    const names = new Set<string>();
    fieldsets.forEach((fs, i) => {
      expect(fs.querySelector("legend")!.textContent).toContain(QUESTIONS[i].question);
      const inputs = fs.querySelectorAll("input");
      expect(inputs.length).toBe(4);
      inputs.forEach((input, j) => {
        expect(input.type).toBe("radio");
        expect(input.parent!.tagName).toBe("LABEL");
        expect(input.parent!.textContent).toContain(QUESTIONS[i].options[j]);
      });
      expect(new Set(inputs.map((x) => x.name)).size).toBe(1);
      names.add(inputs[0].name);
    });
    expect(names.size).toBe(3);
  });

  test("checking marks each question right or wrong in class and text and shows its explanation", async () => {
    const { section } = await run();
    choose(section!, 0, 1);
    choose(section!, 1, 0);
    button(section!, "Periksa jawaban").click();
    await flush();
    const [first, second, third] = section!.querySelectorAll("fieldset");
    expect(first.classList.contains("is-benar")).toBe(true);
    expect(first.textContent).toContain("Benar");
    expect(second.classList.contains("is-salah")).toBe(true);
    expect(second.textContent).toContain("Salah");
    expect(second.textContent).toContain("Becker");
    expect(third.textContent).toContain("Belum dijawab");
    for (const [i, fs] of [first, second, third].entries()) {
      const exp = fs.querySelector(".dawnbook-kuis-penjelasan")!;
      expect(exp.hidden).toBe(false);
      expect(exp.textContent).toContain(QUESTIONS[i].explanation);
    }
  });

  test("an unanswered question is not marked as wrong", async () => {
    const { section } = await run();
    choose(section!, 1, 0);
    button(section!, "Periksa jawaban").click();
    await flush();
    const [first, second] = section!.querySelectorAll("fieldset");
    expect(first.classList.contains("is-kosong")).toBe(true);
    expect(first.classList.contains("is-salah")).toBe(false);
    expect(second.classList.contains("is-salah")).toBe(true);
    expect(second.classList.contains("is-kosong")).toBe(false);
  });

  test("checking marks the right option and the wrong pick, each with words for a screen reader", async () => {
    const { section } = await run();
    choose(section!, 0, 1);
    choose(section!, 1, 0);
    button(section!, "Periksa jawaban").click();
    await flush();
    const marks = section!.querySelectorAll("fieldset").map((fs) =>
      fs.querySelectorAll("label").map((label) => {
        const note = label.querySelector(".dawnbook-kuis-tanda-teks")?.textContent ?? "";
        const right = label.classList.contains("is-jawaban-benar");
        const wrong = label.classList.contains("is-jawaban-salah");
        return [right ? "benar" : "", wrong ? "salah" : "", note.trim()].filter(Boolean).join("|");
      }),
    );
    expect(marks).toEqual([
      ["", "benar|(jawabanmu, benar)", "", ""],
      ["salah|(jawabanmu, salah)", "", "benar|(jawaban yang benar)", ""],
      ["benar|(jawaban yang benar)", "", "", ""],
    ]);
  });

  test("no option carries a mark before checking", async () => {
    const { section } = await run();
    choose(section!, 0, 1);
    expect(section!.querySelectorAll(".dawnbook-kuis-tanda").length).toBe(0);
    expect(section!.querySelectorAll(".is-jawaban-benar").length).toBe(0);
  });

  test("explanations stay hidden before checking", async () => {
    const { section } = await run();
    const explanations = section!.querySelectorAll(".dawnbook-kuis-penjelasan");
    expect(explanations.length).toBe(3);
    for (const exp of explanations) {
      expect(exp.hidden).toBe(true);
    }
  });

  test("checking shows the score as 'N dari M benar'", async () => {
    const { section } = await run();
    choose(section!, 0, 1);
    choose(section!, 1, 2);
    choose(section!, 2, 3);
    button(section!, "Periksa jawaban").click();
    await flush();
    expect(section!.querySelector(".dawnbook-kuis-hasil")!.textContent).toBe("2 dari 3 benar");
  });

  test("checking posts the score with the chapter path and updates the saved line from the response", async () => {
    const { section, calls } = await run({
      get: { status: 200, body: { scores: [] } },
      post: { status: 200, body: { latest_score: 2, best_score: 3, total: 3 } },
    });
    choose(section!, 0, 1);
    choose(section!, 1, 2);
    button(section!, "Periksa jawaban").click();
    await flush();
    const post = quizCalls(calls).find((c) => c.init?.method === "POST");
    expect(post).toBeDefined();
    expect(post!.url).toBe("/api/quiz");
    expect(post!.init!.credentials).toBe("same-origin");
    expect(JSON.parse(post!.init!.body as string)).toEqual({
      bookSlug: BOOK,
      chapterPath: CHAPTER_PATH,
      score: 2,
      total: 3,
    });
    expect(section!.querySelector(".dawnbook-kuis-tersimpan")!.textContent).toBe("Skor terakhir 2/3, terbaik 3/3");
  });

  test("a 401 on saving shows the sign-in note with a link to /sign-in", async () => {
    const { section } = await run({ post: { status: 401, body: { error: "Unauthorized" } } });
    choose(section!, 0, 1);
    button(section!, "Periksa jawaban").click();
    await flush();
    const note = section!.querySelector(".dawnbook-kuis-catatan")!;
    expect(note.textContent).toContain("Masuk untuk menyimpan skormu");
    const link = note.querySelector("a")!;
    expect(link.getAttribute("href")!.startsWith("/sign-in")).toBe(true);
  });

  test("any other saving error adds no note and keeps the result", async () => {
    const { section } = await run({
      get: { status: 200, body: { scores: [] } },
      post: { status: 500, body: { error: "boom" } },
    });
    choose(section!, 0, 1);
    button(section!, "Periksa jawaban").click();
    await flush();
    expect(section!.querySelector(".dawnbook-kuis-catatan")?.textContent ?? "").toBe("");
    expect(section!.querySelector(".dawnbook-kuis-tersimpan")?.textContent ?? "").toBe("");
    expect(section!.querySelector(".dawnbook-kuis-hasil")!.textContent).toBe("1 dari 3 benar");
  });

  test("on load it asks GET /api/quiz for the book and shows the saved score of this chapter only", async () => {
    const { section, calls } = await run({
      get: {
        status: 200,
        body: {
          scores: [
            { book_slug: BOOK, chapter_path: "/books/" + BOOK + "/content/01_pengantar.html", latest_score: 1, best_score: 1, total: 4, updated_at: "2026-12-09 10:00:00" },
            { book_slug: BOOK, chapter_path: CHAPTER_PATH, latest_score: 1, best_score: 3, total: 3, updated_at: "2026-12-09 11:00:00" },
          ],
        },
      },
    });
    const get = quizCalls(calls).find((c) => (c.init?.method ?? "GET") === "GET");
    expect(get).toBeDefined();
    expect(get!.url).toBe("/api/quiz?bookSlug=" + BOOK);
    expect(get!.init!.credentials).toBe("same-origin");
    expect(section!.querySelector(".dawnbook-kuis-tersimpan")!.textContent).toBe("Skor terakhir 1/3, terbaik 3/3");
  });

  test("Ulangi clears the answers, the marks, the explanations and the score", async () => {
    const { section } = await run();
    choose(section!, 0, 1);
    choose(section!, 1, 0);
    button(section!, "Periksa jawaban").click();
    await flush();
    button(section!, "Ulangi").click();
    for (const fs of section!.querySelectorAll("fieldset")) {
      expect(fs.classList.contains("is-benar")).toBe(false);
      expect(fs.classList.contains("is-salah")).toBe(false);
      expect(fs.classList.contains("is-kosong")).toBe(false);
      expect(fs.querySelectorAll(".dawnbook-kuis-tanda").length).toBe(0);
      expect(fs.querySelectorAll(".is-jawaban-benar").length).toBe(0);
      expect(fs.querySelectorAll(".is-jawaban-salah").length).toBe(0);
      expect(fs.querySelectorAll("input").some((x) => x.checked)).toBe(false);
      expect(fs.querySelector(".dawnbook-kuis-penjelasan")!.hidden).toBe(true);
    }
    expect(section!.querySelector(".dawnbook-kuis-hasil")!.textContent).toBe("");
    expect(button(section!, "Periksa jawaban").disabled).toBe(false);
  });

  test("checking with no answer selected still grades but does not POST /api/quiz", async () => {
    const { section, calls } = await run({
      get: { status: 200, body: { scores: [] } },
      post: { status: 200, body: { latest_score: 0, best_score: 3, total: 3 } },
    });
    button(section!, "Periksa jawaban").click();
    await flush();
    expect(section!.querySelector(".dawnbook-kuis-hasil")!.textContent).toBe("0 dari 3 benar");
    expect(quizCalls(calls).filter((c) => c.init?.method === "POST").length).toBe(0);
  });

  test("checking moves keyboard focus to the result paragraph", async () => {
    const { section } = await run();
    choose(section!, 0, 1);
    button(section!, "Periksa jawaban").click();
    await flush();
    const result = section!.querySelector(".dawnbook-kuis-hasil")!;
    expect(result.getAttribute("tabindex")).toBe("-1");
    expect((global as any).document.activeElement).toBe(result);
  });

  test("a load GET that answers after the save POST does not overwrite the saved line", async () => {
    let releaseGet!: () => void;
    const getGate = new Promise<void>((r) => { releaseGet = r; });
    const { section } = await run({
      getGate,
      get: {
        status: 200,
        body: { scores: [{ book_slug: BOOK, chapter_path: CHAPTER_PATH, latest_score: 1, best_score: 1, total: 3, updated_at: "2026-12-09 10:00:00" }] },
      },
      post: { status: 200, body: { latest_score: 2, best_score: 2, total: 3 } },
    });
    choose(section!, 0, 1);
    choose(section!, 1, 2);
    button(section!, "Periksa jawaban").click();
    await flush();
    const saved = section!.querySelector(".dawnbook-kuis-tersimpan")!;
    expect(saved.textContent).toBe("Skor terakhir 2/3, terbaik 2/3");
    releaseGet();
    await flush();
    expect(saved.textContent).toBe("Skor terakhir 2/3, terbaik 2/3");
  });

  test("a page without a quiz block renders nothing and never calls /api/quiz", async () => {
    const { body, calls } = await run({ withBlock: false });
    expect(body.querySelectorAll("fieldset").length).toBe(0);
    expect(quizCalls(calls).length).toBe(0);
  });
});
