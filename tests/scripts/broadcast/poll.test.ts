import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { runOnce } from "../../../scripts/broadcast/run";
import { readState, writeState, type BroadcastState, type QueueItem } from "../../../scripts/broadcast/state";

const TOKEN = "123456:fake-token";
const CHAT = "-1001234567890";
const API = "https://api.telegram.org/bot123456:fake-token/";
// Monday 2027-01-04 19.00 WIB and later days at the same hour.
const MON = Date.UTC(2027, 0, 4, 12, 0);
const DAY = 86_400_000;

const QUIZ: QueueItem = {
  slug: "buku-a/01_satu#3",
  text: "Berapa 1 + 1?",
  url: "https://dawnbook.example.test/books/buku-a/",
  poll: {
    kind: "quiz",
    question: "Berapa 1 + 1?",
    options: ["1", "2", "3", "4"],
    correct: 1,
    explanation: "Satu ditambah satu adalah dua.",
    button: { text: "Baca babnya", url: "https://dawnbook.example.test/books/buku-a/content/07_tujuh" },
  },
};
const POLL: QueueItem = {
  slug: "polling-1",
  text: "Baca kapan?",
  url: "https://dawnbook.example.test/",
  poll: { kind: "poll", question: "Baca kapan?", options: ["Pagi", "Malam"], multiple: true },
};

function state(over: Partial<BroadcastState> = {}): BroadcastState {
  return {
    version: 1, createdAt: "2027-01-01T00:00:00.000Z", queue: [QUIZ, POLL], sent: [],
    inFlight: null, paused: null, doneNotifiedAt: null, ...over,
  };
}

let root: string;
let stateDir: string;
let envFile: string;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "broadcast-poll-"));
  stateDir = join(root, "state");
  envFile = join(root, ".env");
  await writeFile(envFile, "TELEGRAM_BOT_TOKEN=" + TOKEN + "\nDAWNBOOK_TELEGRAM_CHAT_ID=" + CHAT + "\n");
});
afterEach(() => rm(root, { recursive: true, force: true }));

type Answer = { status: number; body: unknown } | "throw";
const OK_SEND: Answer = { status: 200, body: { ok: true, result: { message_id: 7 } } };
const OK_STOP: Answer = { status: 200, body: { ok: true, result: { total_voter_count: 42 } } };
const REFUSED: Answer = { status: 400, body: { ok: false, description: "poll has already been closed " + TOKEN } };

async function run(now: number, answers: { send?: Answer; stop?: Answer; dryRun?: boolean; wakesAt?: number } = {}) {
  let clock = now;
  let gets = 0;
  const posts: { method: string; body: any }[] = [];
  const logs: string[] = [];
  const notes: string[] = [];
  const code = await runOnce({
    stateDir, envFile, now: () => clock, dryRun: answers.dryRun,
    sleep: async () => {
      clock = answers.wakesAt ?? clock;
    },
    log: (t) => logs.push(t), notify: (t) => notes.push(t),
    fetch: (async (input: string | URL | Request, init?: RequestInit) => {
      const url = input.toString();
      if (!url.startsWith(API)) {
        if (answers.wakesAt && gets++ === 0) throw new TypeError("fetch failed");
        return new Response("ok", { status: 200 });
      }
      const method = url.slice(API.length);
      posts.push({ method, body: JSON.parse(String(init?.body)) });
      const answer = method === "stopPoll" ? (answers.stop ?? OK_STOP) : (answers.send ?? OK_SEND);
      if (answer === "throw") throw new TypeError("fetch failed");
      return new Response(JSON.stringify(answer.body), { status: answer.status });
    }) as typeof fetch,
  });
  return { code, posts, logs, notes };
}

describe("poll items", () => {
  test("sends a quiz with its answer, explanation and chapter button", async () => {
    await writeState(stateDir, state());
    const r = await run(MON);
    expect(r.code).toBe(0);
    expect(r.posts).toEqual([{
      method: "sendPoll",
      body: {
        chat_id: CHAT, type: "quiz", is_anonymous: true, question: "Berapa 1 + 1?",
        options: [{ text: "1" }, { text: "2" }, { text: "3" }, { text: "4" }],
        correct_option_ids: [1], explanation: "Satu ditambah satu adalah dua.",
        reply_markup: { inline_keyboard: [[{ text: "Baca babnya", url: "https://dawnbook.example.test/books/buku-a/content/07_tujuh" }]] },
      },
    }]);
    expect((await readState(stateDir))?.sent).toEqual([{ slug: QUIZ.slug, at: "2027-01-04T12:00:00.000Z", messageId: 7 }]);
  });

  test("sends a regular poll without quiz fields or a button", async () => {
    await writeState(stateDir, state({ queue: [POLL] }));
    const r = await run(MON);
    expect(r.posts[0].body).toEqual({
      chat_id: CHAT, type: "regular", is_anonymous: true, question: "Baca kapan?",
      options: [{ text: "Pagi" }, { text: "Malam" }], allows_multiple_answers: true,
    });
  });

  test("a laptop that sleeps through the link check never sends late", async () => {
    const saturday = MON + 5 * DAY;
    await writeState(stateDir, state());
    const sunday = await run(saturday, { wakesAt: saturday + 13 * 3_600_000 });
    const sameNight = await run(saturday, { wakesAt: saturday + 3 * 3_600_000 });
    const nextEvening = await run(saturday, { wakesAt: saturday + DAY });
    expect([sunday, sameNight, nextEvening].map((r) => [r.code, r.posts.length])).toEqual([[0, 0], [0, 0], [0, 0]]);
    expect(await readState(stateDir)).toEqual(state());
  });

  test("pauses after a refused send, hides the token and does not try again", async () => {
    await writeState(stateDir, state());
    const first = await run(MON, { send: REFUSED });
    const second = await run(MON + 3_600_000);
    expect([first.code, first.posts.length, second.posts.length]).toEqual([1, 1, 0]);
    expect((await readState(stateDir))?.paused?.attempt).toBe(QUIZ.slug);
    expect([...first.logs, ...first.notes].join("\n")).not.toContain(TOKEN);
  });
});

describe("closing polls", () => {
  const sentQuiz = { slug: QUIZ.slug, at: new Date(MON).toISOString(), messageId: 7 };

  test("leaves a poll open before three days have passed", async () => {
    await writeState(stateDir, state({ sent: [sentQuiz] }));
    const r = await run(MON + 2 * DAY);
    expect(r.posts.map((p) => p.method)).toEqual(["sendPoll"]);
  });

  test("closes it after three days, stores the voters, then sends the next item", async () => {
    await writeState(stateDir, state({ sent: [sentQuiz] }));
    const r = await run(MON + 3 * DAY);
    expect(r.posts.map((p) => p.method)).toEqual(["stopPoll", "sendPoll"]);
    expect(r.posts[0].body).toEqual({
      chat_id: CHAT, message_id: 7,
      reply_markup: { inline_keyboard: [[{ text: "Baca babnya", url: "https://dawnbook.example.test/books/buku-a/content/07_tujuh" }]] },
    });
    expect((await readState(stateDir))?.sent[0]).toEqual({ ...sentQuiz, voters: 42 });
    expect((await run(MON + 3 * DAY + 3_600_000)).posts).toEqual([]);
  });

  test("closes the last poll after the queue is done", async () => {
    await writeState(stateDir, state({ queue: [QUIZ], sent: [sentQuiz], doneNotifiedAt: "2027-01-05T12:00:00.000Z" }));
    const r = await run(MON + 3 * DAY);
    expect(r.posts.map((p) => p.method)).toEqual(["stopPoll"]);
  });

  test("a refused close is not repeated and does not block the next post", async () => {
    await writeState(stateDir, state({ sent: [sentQuiz] }));
    const r = await run(MON + 3 * DAY, { stop: REFUSED });
    expect([r.code, ...r.posts.map((p) => p.method)]).toEqual([0, "stopPoll", "sendPoll"]);
    expect((await readState(stateDir))?.sent[0].voters).toBeNull();
    expect((await run(MON + 3 * DAY + 3_600_000)).posts).toEqual([]);
    expect(r.logs.join("\n")).not.toContain(TOKEN);
  });

  test("a close lost to the network is tried again on a later run", async () => {
    await writeState(stateDir, state({ sent: [sentQuiz] }));
    await run(MON + 3 * DAY, { stop: "throw" });
    expect((await readState(stateDir))?.sent[0]).toEqual(sentQuiz);
    const later = await run(MON + 3 * DAY + 3_600_000);
    expect(later.posts.map((p) => p.method)).toEqual(["stopPoll"]);
  });

  test("a rejected token at close time keeps the poll waiting for a count", async () => {
    await writeState(stateDir, state({ sent: [sentQuiz] }));
    await run(MON + 3 * DAY, { stop: { status: 401, body: { ok: false, description: "Unauthorized" } } });
    expect((await readState(stateDir))?.sent[0]).toEqual(sentQuiz);
  });

  test("a dry run closes and sends nothing", async () => {
    await writeState(stateDir, state({ sent: [sentQuiz] }));
    expect((await run(MON + 3 * DAY, { dryRun: true })).posts).toEqual([]);
  });
});
