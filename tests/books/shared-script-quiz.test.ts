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

const LOADED: Route = {
  status: 200,
  body: { version: "v1", questions: QUESTIONS.map(({ question, options }) => ({ question, options })), saved: null },
};
const UNAUTHORIZED: Route = { status: 401, body: { error: "Unauthorized" } };

describe("Shared script chapter quiz", () => {
  const scriptContent = readFileSync(join(import.meta.dir, "../../books/shared-script.js"), "utf-8");
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    delete (global as any).window;
    delete (global as any).document;
    delete (global as any).sessionStorage;
  });

  // Stands in for functions/api/quiz.ts, which has its own tests.
  function grade(init: RequestInit): Route {
    const { answers } = JSON.parse(init.body as string) as { answers: (number | null)[] };
    const results = QUESTIONS.map((q, i) => ({ correct: answers[i] === q.answer_index, answer_index: q.answer_index, explanation: q.explanation }));
    const score = results.filter((r) => r.correct).length;
    const saved = { latest_score: score, total: 3, best_score: 6, best_total: 6 };
    return { status: 200, body: { score, total: 3, results, saved, points_earned: score * 10 } };
  }

  function setup(opts: { withBlock?: boolean; get?: Route; post?: Route } = {}) {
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
      section.setAttribute("data-kuis-jumlah", "3");
    }

    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const routes = { get: opts.get ?? LOADED, post: opts.post };
    global.fetch = mock(async (input: any, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.startsWith("/api/quiz")) {
        const route = init?.method === "POST" ? (routes.post ?? grade(init)) : routes.get;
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
    return { body, section, calls, routes };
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
    const inputs = section.querySelectorAll("fieldset")[questionIndex].querySelectorAll("input");
    inputs.forEach((input, i) => { input.checked = i === optionIndex; });
    for (let n: FakeNode | null = inputs[optionIndex]; n; n = n.parent) {
      (n.listeners.change || []).forEach((fn) => fn({ target: inputs[optionIndex] }));
    }
  }
  const text = (section: FakeNode, cls: string) => section.querySelector("." + cls)?.textContent ?? "";
  const buttons = (section: FakeNode) =>
    section.querySelectorAll("button").filter((b) => !b.hidden).map((b) => b.textContent.trim());
  async function answerAndCheck(section: FakeNode, picks: number[]) {
    picks.forEach((pick, i) => choose(section, i, pick));
    button(section, "Periksa jawaban").click();
    await flush();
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

  test("asks for the questions of this chapter with the session cookie, and nothing else", async () => {
    const { calls } = await run();
    const quiz = quizCalls(calls);
    expect(quiz.length).toBe(1);
    expect(quiz[0].url).toBe("/api/quiz/questions?bookSlug=" + BOOK + "&chapterPath=" + encodeURIComponent(CHAPTER_PATH));
    expect(quiz[0].init!.credentials).toBe("same-origin");
  });

  test("a signed-out visitor sees how many questions wait and a sign-in button that returns here", async () => {
    const { section } = await run({ get: UNAUTHORIZED });
    expect(section!.querySelectorAll("fieldset").length).toBe(0);
    expect(section!.textContent).toContain("3 soal menunggumu");
    expect(section!.querySelectorAll("button").length).toBe(0);
    const link = section!.querySelector("a")!;
    expect(link.textContent).toBe("Masuk");
    expect(link.href).toBe("/sign-in?redirect_url=" + encodeURIComponent("/books/" + BOOK + "/content/02_investasi"));
  });

  test("a chapter whose quiz is gone shows no empty box", async () => {
    const { section } = await run({ get: { status: 404, body: { error: "No quiz" } } });
    expect(section!.hidden).toBe(true);
  });

  test("a failed load says so and can be tried again", async () => {
    const { section, routes } = await run({ get: { status: 500, body: { error: "boom" } } });
    expect(section!.textContent).toContain("belum bisa dimuat");
    routes.get = LOADED;
    button(section!, "Coba lagi").click();
    await flush();
    expect(section!.querySelectorAll("fieldset").length).toBe(3);
    expect(section!.textContent).not.toContain("belum bisa dimuat");
  });

  test("shows the saved score, each number with its own total", async () => {
    const saved = { latest_score: 1, total: 3, best_score: 6, best_total: 6 };
    const { section } = await run({ get: { status: 200, body: { ...(LOADED.body as object), saved } } });
    expect(text(section!, "dawnbook-kuis-tersimpan")).toBe("Skor terakhir 1/3, terbaik 6/6");
  });

  test("before checking there is no mark, no explanation and no Ulangi button", async () => {
    const { section } = await run();
    choose(section!, 0, 1);
    expect(section!.querySelectorAll(".dawnbook-kuis-tanda").length).toBe(0);
    expect(section!.querySelectorAll(".dawnbook-kuis-penjelasan").every((e) => e.hidden)).toBe(true);
    expect(buttons(section!)).toEqual(["Periksa jawaban"]);
  });

  test("counts the answered questions while the reader works", async () => {
    const { section } = await run();
    expect(text(section!, "dawnbook-kuis-catatan")).toBe("0 dari 3 soal terjawab");
    choose(section!, 0, 1);
    choose(section!, 0, 2);
    choose(section!, 2, 0);
    expect(text(section!, "dawnbook-kuis-catatan")).toBe("2 dari 3 soal terjawab");
  });

  test("checking with open questions sends nothing and leads to the first open one", async () => {
    const { section, calls } = await run();
    await answerAndCheck(section!, [1]);
    expect(quizCalls(calls).length).toBe(1);
    expect(text(section!, "dawnbook-kuis-catatan")).toBe("Masih ada 2 soal yang belum kamu jawab.");
    const second = section!.querySelectorAll("fieldset")[1];
    expect((global as any).document.activeElement).toBe(second.querySelector("input"));
  });

  test("checking sends the picked options, never a score", async () => {
    const { section, calls } = await run();
    await answerAndCheck(section!, [1, 0, 0]);
    const post = quizCalls(calls).find((c) => c.init?.method === "POST")!;
    expect(post.url).toBe("/api/quiz");
    expect(post.init!.credentials).toBe("same-origin");
    expect(JSON.parse(post.init!.body as string)).toEqual({
      bookSlug: BOOK,
      chapterPath: CHAPTER_PATH,
      version: "v1",
      answers: [1, 0, 0],
    });
  });

  test("marks each question and option from the server's answer, with words for a screen reader", async () => {
    const { section } = await run();
    await answerAndCheck(section!, [1, 0, 0]);
    const fieldsets = section!.querySelectorAll("fieldset");
    expect(fieldsets.map((f) => [f.classList.contains("is-benar"), f.classList.contains("is-salah")])).toEqual([
      [true, false],
      [false, true],
      [true, false],
    ]);
    expect(fieldsets[1].textContent).toContain("Salah. Jawaban yang benar: Becker.");
    fieldsets.forEach((f, i) => {
      const explanation = f.querySelector(".dawnbook-kuis-penjelasan")!;
      expect(explanation.hidden).toBe(false);
      expect(explanation.textContent).toBe(QUESTIONS[i].explanation);
    });
    const marks = fieldsets.map((f) =>
      f.querySelectorAll("label").map((label) => (label.querySelector(".dawnbook-kuis-tanda-teks")?.textContent ?? "").trim()),
    );
    expect(marks).toEqual([
      ["", "(jawabanmu, benar)", "", ""],
      ["(jawabanmu, salah)", "", "(jawaban yang benar)", ""],
      ["(jawabanmu, benar)", "", "", ""],
    ]);
  });

  test("after checking, the score shows and has the focus, the options are locked and only Ulangi is left", async () => {
    const { section } = await run();
    await answerAndCheck(section!, [1, 0, 0]);
    const result = section!.querySelector(".dawnbook-kuis-hasil")!;
    expect(result.textContent).toBe("2 dari 3 benar, +20 poin");
    expect(result.getAttribute("tabindex")).toBe("-1");
    expect((global as any).document.activeElement).toBe(result);
    expect(text(section!, "dawnbook-kuis-tersimpan")).toBe("Skor terakhir 2/3, terbaik 6/6");
    expect(section!.querySelector(".dawnbook-kuis-catatan")!.querySelector("a")!.href).toBe("/profil");
    expect(section!.querySelectorAll("input").every((input) => input.disabled)).toBe(true);
    expect(buttons(section!)).toEqual(["Ulangi"]);
  });

  const failures: [string, Route, string][] = [
    ["a lost session asks to sign in again", UNAUTHORIZED, "Masuk lagi untuk memeriksa jawabanmu"],
    ["changed questions ask for a reload", { status: 409, body: {} }, "Soal kuis ini baru diperbarui"],
    ["a server error can be tried again", { status: 500, body: {} }, "Jawabanmu belum bisa diperiksa"],
  ];
  for (const [label, post, message] of failures) {
    test(`${label}, and the picks stay`, async () => {
      const { section } = await run({ post });
      await answerAndCheck(section!, [1, 0, 0]);
      expect(text(section!, "dawnbook-kuis-catatan")).toContain(message);
      expect(text(section!, "dawnbook-kuis-hasil")).toBe("");
      expect(section!.querySelectorAll("input").filter((input) => input.checked && !input.disabled).length).toBe(3);
      expect(button(section!, "Periksa jawaban").disabled).toBe(false);
    });
  }

  test("an attempt that earns nothing shows the score alone", async () => {
    const { section } = await run();
    await answerAndCheck(section!, [0, 0, 1]);
    expect(text(section!, "dawnbook-kuis-hasil")).toBe("0 dari 3 benar");
  });

  test("two quick presses send one attempt", async () => {
    const { section, calls } = await run();
    [1, 0, 0].forEach((pick, i) => choose(section!, i, pick));
    const check = button(section!, "Periksa jawaban");
    check.click();
    check.click();
    await flush();
    expect(quizCalls(calls).filter((c) => c.init?.method === "POST").length).toBe(1);
  });

  test("Ulangi clears the attempt and leads back to the first question", async () => {
    const { section } = await run();
    await answerAndCheck(section!, [1, 0, 0]);
    button(section!, "Ulangi").click();
    for (const f of section!.querySelectorAll("fieldset")) {
      expect(f.className).toBe("dawnbook-kuis-soal");
      expect(f.querySelectorAll(".dawnbook-kuis-tanda").length).toBe(0);
      expect(f.querySelectorAll("label").every((label) => label.className === "dawnbook-kuis-pilihan")).toBe(true);
      expect(f.querySelectorAll("input").some((input) => input.checked || input.disabled)).toBe(false);
      expect(f.querySelector(".dawnbook-kuis-penjelasan")!.hidden).toBe(true);
    }
    expect(text(section!, "dawnbook-kuis-hasil")).toBe("");
    expect(text(section!, "dawnbook-kuis-catatan")).toBe("0 dari 3 soal terjawab");
    expect(buttons(section!)).toEqual(["Periksa jawaban"]);
    expect((global as any).document.activeElement).toBe(section!.querySelector("input"));
  });

  test("a page without a quiz block renders nothing and never calls /api/quiz", async () => {
    const { body, calls } = await run({ withBlock: false });
    expect(body.querySelectorAll("fieldset").length).toBe(0);
    expect(quizCalls(calls).length).toBe(0);
  });
});
