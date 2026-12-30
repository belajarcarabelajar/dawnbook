import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { isPublicPath } from "../../functions/lib/gating";
import { main, questionHash } from "../../scripts/telegram-quiz";
import { readState, writeState } from "../../scripts/broadcast/state";

const DAY = 86_400_000;
const MON = Date.UTC(2027, 0, 4, 12, 0);
const REPO = join(import.meta.dir, "..", "..");
const SEEN = { question: "Soal nomor 1?", options: ["a", "b", "c", "d"], answer_index: 2, explanation: "Karena c." };
const question = (n: number, over: object = {}) => ({
  question: "Soal nomor " + n + "?", options: ["a", "b", "c", "d"], answer_index: 2, explanation: "Karena c.", ...over,
});

let root: string;
let stateDir: string;
let envFile: string;

async function fixture(questions: ReturnType<typeof question>[], picks: object = {}) {
  await writeFile(join(root, "data", "quiz", "buku-a.json"), JSON.stringify({ book: "buku-a", chapters: { "content/01_satu.html": questions } }));
  await writeFile(join(root, "data", "telegram-quiz.json"), JSON.stringify({
    startsOn: "2027-01-04",
    quizzes: questions.map((q, index) => ({ book: "buku-a", chapter: "content/01_satu.html", index, starts: "Soal nomor ", hash: questionHash(q) })),
    polls: [{ question: "Baca kapan?", options: ["Pagi", "Malam"], multiple: false }],
    ...picks,
  }));
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "telegram-quiz-"));
  stateDir = join(root, "state");
  envFile = join(root, ".env");
  await writeFile(envFile, "TELEGRAM_BOT_TOKEN=1:x\nDAWNBOOK_TELEGRAM_CHAT_ID=-100\n");
  await mkdir(join(root, "data", "quiz"), { recursive: true });
  await writeFile(join(root, "data", "premium-books.json"), JSON.stringify({ books: { "buku-premium": {} } }));
  await fixture([question(1), question(2)]);
});
afterEach(() => rm(root, { recursive: true, force: true }));

async function cli(argv: string[], now = MON, rootDir = root) {
  const logs: string[] = [];
  const notes: string[] = [];
  const posts: any[] = [];
  const code = await main(argv, {
    rootDir, stateDir, envFile, now: () => now, log: (t) => logs.push(t), notify: (t) => notes.push(t),
    fetch: (async (input: string | URL | Request, init?: RequestInit) => {
      // The site answers 401 for every chapter that needs a sign-in.
      if (init?.method !== "POST") return new Response(null, { status: isPublicPath(new URL(input.toString()).pathname) ? 200 : 401 });
      posts.push({ method: input.toString().split("/").pop(), ...JSON.parse(String(init.body)) });
      return new Response(JSON.stringify({ ok: true, result: { message_id: posts.length, total_voter_count: 5 } }), { status: 200 });
    }) as typeof fetch,
  });
  return { code, logs, notes, posts, out: logs.join("\n") };
}
const sentOn = async (now: number) => (await cli(["run"], now)).posts.filter((p) => p.method === "sendPoll").map((p) => p.question);

describe("init", () => {
  test("freezes the picked questions with their answer and chapter link", async () => {
    expect((await cli(["init"])).code).toBe(0);
    const state = await readState(stateDir);
    expect(state?.startsOn).toBe("2027-01-04");
    expect(state?.queue[0].url).toBe("https://dawnbook.belajarcarabelajar.com/books/buku-a/");
    expect(state?.queue[0].poll).toEqual({
      kind: "quiz", question: "Soal nomor 1?", options: ["a", "b", "c", "d"], correct: 2, explanation: "Karena c.",
      button: { text: "Baca babnya", url: "https://dawnbook.belajarcarabelajar.com/books/buku-a/content/01_satu" },
    });
    expect(state?.queue.at(-1)?.poll).toEqual({ kind: "poll", question: "Baca kapan?", options: ["Pagi", "Malam"], multiple: false });
  });

  test("--dry-run prints every message and writes nothing", async () => {
    const r = await cli(["init", "--dry-run"]);
    expect(r.out).toContain("Soal nomor 2?");
    expect(r.out).toContain("* c");
    expect(await readState(stateDir)).toBeNull();
  });

  test("refuses to overwrite a state", async () => {
    await cli(["init"]);
    expect((await cli(["init"])).code).toBe(1);
  });

  const long = (n: number) => "Soal nomor ".padEnd(n, "x");
  test.each([
    ["a question over 300 characters", { question: long(301) }],
    ["an option over 100 characters", { options: ["a", "b", "x".repeat(101), "d"] }],
    ["an explanation over 200 characters", { explanation: "x".repeat(201) }],
  ])("refuses %s", async (_name, over) => {
    await fixture([question(1, over)]);
    expect((await cli(["init"])).code).toBe(1);
    expect(await readState(stateDir)).toBeNull();
  });

  test.each([
    ["question", { question: "Soal nomor satu?" }],
    ["option", { options: ["a", "b", "c", "e"] }],
    ["answer", { answer_index: 1 }],
    ["explanation", { explanation: "Karena d." }],
  ])("refuses a question whose %s changed after the approval", async (_name, over) => {
    const pick = { book: "buku-a", chapter: "content/01_satu.html", index: 0, starts: "Soal nomor ", hash: questionHash(SEEN) };
    await fixture([question(1, over)], { quizzes: [pick] });
    const r = await cli(["init"]);
    expect([r.code, await readState(stateDir)]).toEqual([1, null]);
    expect(r.out).toContain("changed");
  });

  test.each([
    ["a poll question over 300 characters", { polls: [{ question: long(301), options: ["Pagi", "Malam"], multiple: false }] }],
    ["a poll option over 100 characters", { polls: [{ question: "Baca kapan?", options: ["Pagi", "x".repeat(101)], multiple: false }] }],
    ["a missing start date", { startsOn: undefined }],
    ["a start date in another form", { startsOn: "4 Januari 2027" }],
  ])("refuses %s", async (_name, picks) => {
    await fixture([question(1)], picks);
    expect((await cli(["init"])).code).toBe(1);
    expect(await readState(stateDir)).toBeNull();
  });

  test("accepts texts exactly at the limits", async () => {
    await fixture([question(1, { question: long(300), options: ["a", "b", "x".repeat(100), "d"], explanation: "x".repeat(200) })]);
    expect((await cli(["init"])).code).toBe(0);
  });

  test("refuses a premium book and an unknown question", async () => {
    const pick = { book: "buku-a", chapter: "content/01_satu.html", index: 0, starts: "Soal nomor ", hash: questionHash(SEEN) };
    await writeFile(join(root, "data", "quiz", "buku-premium.json"), JSON.stringify({ chapters: { "content/01_satu.html": [question(1)] } }));
    await fixture([question(1)], { quizzes: [{ ...pick, book: "buku-premium" }] });
    const premium = await cli(["init"]);
    await fixture([question(1)], { quizzes: [{ ...pick, index: 9 }] });
    expect([premium.code, (await cli(["init"])).code]).toEqual([1, 1]);
    expect(premium.out).toContain("premium");
  });

  test("the picks in the repository fit Telegram and match data/quiz", async () => {
    const r = await cli(["init"], MON, REPO);
    expect([r.code, (await readState(stateDir))?.queue.length]).toEqual([0, 14]);
  });
});

describe("run", () => {
  test("sends nothing before the start date", async () => {
    await cli(["init"]);
    expect(await sentOn(MON - DAY)).toEqual([]);
    expect(await sentOn(MON - 2 * DAY)).toEqual([]);
  });

  test("sends quizzes on weekdays and the poll only on Sunday", async () => {
    await cli(["init"]);
    expect(await sentOn(MON)).toEqual(["Soal nomor 1?"]);
    expect(await sentOn(MON + 5 * DAY)).toEqual(["Soal nomor 2?"]);
    expect(await sentOn(MON + 6 * DAY)).toEqual(["Baca kapan?"]);
  });

  test("a Sunday with quizzes left sends only the poll", async () => {
    await fixture([question(1)], { polls: [] });
    await cli(["init"]);
    const sunday = await cli(["run"], MON + 6 * DAY);
    expect([sunday.code, sunday.posts.length, sunday.notes.length]).toEqual([0, 0, 0]);
  });

  test("every approved quiz passes the link check of the live site", async () => {
    await cli(["init"], MON, REPO);
    for (const day of [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12]) expect((await sentOn(MON + day * DAY)).length).toBe(1);
  });

  test("a Saturday without quizzes left does not send the poll early", async () => {
    await fixture([question(1)]);
    await cli(["init"]);
    await sentOn(MON);
    const saturday = await cli(["run"], MON + 5 * DAY);
    expect([saturday.code, saturday.notes.length]).toEqual([0, 0]);
    expect(saturday.posts.map((p) => p.method)).toEqual(["stopPoll"]);
  });

  test("notifies once when everything has been sent", async () => {
    await fixture([question(1)], { polls: [] });
    await cli(["init"]);
    await sentOn(MON);
    const done = await cli(["run"], MON + DAY);
    const again = await cli(["run"], MON + 2 * DAY);
    expect([done.notes.length, again.notes.length, done.posts.length]).toEqual([1, 0, 0]);
    expect(done.notes[0]).toContain("kuis");
  });
});

describe("status and preview", () => {
  test("status shows open polls and polls without a count", async () => {
    await cli(["init"]);
    await sentOn(MON);
    expect((await cli(["status"])).out).toContain("masih terbuka: Soal nomor 1?");
    const state = (await readState(stateDir))!;
    await writeState(stateDir, { ...state, sent: [{ ...state.sent[0], messageId: null }] });
    expect((await cli(["status"])).out).toContain("jumlah tidak tercatat, lihat di grup: Soal nomor 1?");
  });

  test("status lists the voters of a closed poll", async () => {
    await cli(["init"]);
    await sentOn(MON);
    await sentOn(MON + 3 * DAY);
    const r = await cli(["status"]);
    expect(r.out).toContain("Terkirim 2/3");
    expect(r.out).toContain("5 penjawab: Soal nomor 1?");
  });

  test("preview sends one quiz and one poll to the given chat and keeps no state", async () => {
    const r = await cli(["preview", "--chat", "555"]);
    expect(r.posts.map((p) => [p.method, p.chat_id, p.type])).toEqual([["sendPoll", "555", "quiz"], ["sendPoll", "555", "regular"]]);
    expect(await readState(stateDir)).toBeNull();
  });

  test.each(["-100", "-200", "@thegroup", "0", ""])("preview refuses %p, which is not a private chat", async (chat) => {
    const r = await cli(["preview", "--chat", chat]);
    expect([r.code, r.posts.length]).toEqual([2, 0]);
  });

  test("an unknown command is a usage error", async () => {
    expect((await cli(["kirim"])).code).toBe(2);
  });
});
