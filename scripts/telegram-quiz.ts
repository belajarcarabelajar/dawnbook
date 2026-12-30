/**
 * Quizzes and polls for the Dawnbook Telegram group (GEMINI.md sections 28 and
 * 33): one quiz from Monday to Saturday and one poll on Sunday, at 19.00 WIB.
 *
 * `data/telegram-quiz.json` names the approved questions; `init` reads them from
 * `data/quiz`, checks Telegram's limits and freezes the queue. The guarded run is
 * the one of the old-book broadcast (`scripts/broadcast/run.ts`).
 *
 *   bun run scripts/telegram-quiz.ts init [--dry-run] | run [--dry-run] | status |
 *     preview --chat <id> | pause [--reason <text>] | resume [--sent | --not-sent]
 */
import { createHash } from "node:crypto";
import { homedir } from "node:os";
import { join } from "node:path";
import { SITE_URL, chapterUrl, readJson } from "./announce-new-books";
import { desktopNotify, parseArgs, pauseOrResume } from "./broadcast-old-books";
import { sendPoll } from "./broadcast/poll";
import { describeStatus, runOnce } from "./broadcast/run";
import { DEFAULT_ENV_FILE, readState, readTelegramEnv, wibClock, writeState, type BroadcastState, type QueueItem } from "./broadcast/state";

const STATE_DIR = join(homedir(), ".local", "state", "dawnbook-kuis");
const USAGE =
  "usage: telegram-quiz.ts init [--dry-run] | run [--dry-run] | status | preview --chat <id> | " +
  "pause [--reason <text>] | resume [--sent | --not-sent]";

interface QuizPick { book: string; chapter: string; index: number; starts: string; hash: string }
interface PollPick { question: string; options: string[]; multiple: boolean }
interface Picks { startsOn: string; quizzes: QuizPick[]; polls: PollPick[] }
interface Question { question: string; options: string[]; answer_index: number; explanation: string }

function checkLimits(where: string, question: string, options: string[], explanation = ""): void {
  if (question.length > 300) throw new Error(`${where}: question is ${question.length} characters, Telegram allows 300`);
  if (options.length < 2 || options.length > 12) throw new Error(`${where}: ${options.length} options`);
  if (options.some((o) => o.length === 0 || o.length > 100)) throw new Error(`${where}: an option is empty or over 100 characters`);
  if (explanation.length > 200) throw new Error(`${where}: explanation is ${explanation.length} characters, Telegram allows 200`);
}

/** Ties an approval to the exact question, options, answer and explanation. */
export function questionHash(q: Question): string {
  return createHash("sha256").update(JSON.stringify([q.question, q.options, q.answer_index, q.explanation])).digest("hex").slice(0, 12);
}

async function quizItem(rootDir: string, premium: Set<string>, pick: QuizPick): Promise<QueueItem> {
  const where = `${pick.book} ${pick.chapter} #${pick.index}`;
  if (premium.has(pick.book)) throw new Error(`${where}: premium books stay out of the group`);
  const bank = (await readJson(join(rootDir, "data", "quiz", `${pick.book}.json`))) as { chapters: Record<string, Question[]> };
  const q = bank.chapters[pick.chapter]?.[pick.index];
  if (!q) throw new Error(`${where}: no such question`);
  if (questionHash(q) !== pick.hash) throw new Error(`${where}: the question changed since it was approved (hash ${questionHash(q)})`);
  if (!q.options[q.answer_index]) throw new Error(`${where}: no right answer`);
  checkLimits(where, q.question, q.options, q.explanation);
  return {
    slug: `${pick.book}/${pick.chapter}#${pick.index}`,
    text: [q.question, ...q.options.map((o, i) => `${i === q.answer_index ? "*" : "-"} ${o}`), `> ${q.explanation}`].join("\n"),
    // Chapters after the first need a sign-in and answer 401, so the link check reads the open book page.
    url: `${SITE_URL}/books/${pick.book}/`,
    poll: {
      kind: "quiz",
      question: q.question,
      options: q.options,
      correct: q.answer_index,
      explanation: q.explanation,
      button: { text: "Baca babnya", url: chapterUrl(pick.book, pick.chapter.replace(/\.html$/, "")) },
    },
  };
}

async function buildQueue(rootDir: string): Promise<{ startsOn: string; queue: QueueItem[] }> {
  const picks = (await readJson(join(rootDir, "data", "telegram-quiz.json"))) as Picks;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(picks.startsOn ?? "")) throw new Error("startsOn must be a date like 2027-01-04");
  const premium = new Set(Object.keys(((await readJson(join(rootDir, "data", "premium-books.json"))) as { books: object }).books));
  const queue: QueueItem[] = [];
  for (const pick of picks.quizzes) queue.push(await quizItem(rootDir, premium, pick));
  picks.polls.forEach((p, i) => {
    checkLimits(`poll ${i + 1}`, p.question, p.options);
    queue.push({
      slug: `poll-${i + 1}`,
      text: [p.question, ...p.options.map((o) => `- ${o}`)].join("\n"),
      url: `${SITE_URL}/`,
      poll: { kind: "poll", ...p },
    });
  });
  return { startsOn: picks.startsOn, queue };
}

/** Sunday takes the next poll, every other day the next quiz, so a missed day never moves one onto the other. */
function pickForDay(state: BroadcastState, nowMs: number): QueueItem | undefined {
  const { date } = wibClock(nowMs);
  if (state.startsOn && date < state.startsOn) return undefined;
  const kind = new Date(`${date}T00:00:00Z`).getUTCDay() === 0 ? "poll" : "quiz";
  const sent = new Set(state.sent.map((s) => s.slug));
  return state.queue.find((q) => q.poll?.kind === kind && !sent.has(q.slug));
}

function resultLines(state: BroadcastState): string[] {
  const question = new Map(state.queue.map((q) => [q.slug, q.poll?.question]));
  return state.sent.map((s) => {
    const result =
      typeof s.voters === "number"
        ? `${s.voters} penjawab`
        : s.voters === null || s.messageId === null
          ? "jumlah tidak tercatat, lihat di grup"
          : "masih terbuka";
    return `${result}: ${question.get(s.slug)}`;
  });
}

type Deps = Partial<{ rootDir: string; stateDir: string; envFile: string; now: () => number; fetch: typeof fetch;
  notify: (t: string) => void; log: (t: string) => void }>;

export async function main(argv: string[], deps: Deps = {}): Promise<number> {
  const rootDir = deps.rootDir ?? process.cwd();
  const stateDir = deps.stateDir ?? STATE_DIR;
  const envFile = deps.envFile ?? DEFAULT_ENV_FILE;
  const now = deps.now ?? Date.now;
  const fetchImpl = deps.fetch ?? fetch;
  const log = deps.log ?? console.log;
  const notify = deps.notify ?? ((text: string) => desktopNotify(text, "Dawnbook kuis"));
  try {
    if (argv[0] === "preview") {
      const { token } = await readTelegramEnv(envFile);
      if (argv.length !== 3 || argv[1] !== "--chat" || !/^[1-9]\d*$/.test(argv[2])) {
        // Telegram group ids are negative.
        log(`preview needs the numeric id of a private chat\n${USAGE}`);
        return 2;
      }
      if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
      const { queue } = await buildQueue(rootDir);
      for (const kind of ["quiz", "poll"]) {
        const item = queue.find((q) => q.poll?.kind === kind);
        if (item) log(`${kind}: message ${await sendPoll(token, argv[2], item, fetchImpl)}`);
      }
      return 0;
    }
    const args = parseArgs(argv);
    if (typeof args === "string" || args.manifest) {
      log(USAGE);
      return 2;
    }
    const nowIso = new Date(now()).toISOString();
    if (args.command === "init") {
      if (!args.dryRun && (await readState(stateDir))) {
        log(`state already exists in ${stateDir}; refusing to overwrite`);
        return 1;
      }
      const { startsOn, queue } = await buildQueue(rootDir);
      log(queue.map((item, i) => `${i + 1}. ${item.text}\n${item.url}`).join("\n\n"));
      log(`${queue.length} items queued, starting ${startsOn}`);
      if (args.dryRun) return 0;
      await writeState(stateDir, { version: 1, createdAt: nowIso, startsOn, queue, sent: [], inFlight: null, paused: null, doneNotifiedAt: null });
      return 0;
    }
    if (args.command === "run") {
      return await runOnce({
        stateDir, envFile, now, fetch: fetchImpl, notify, log, dryRun: args.dryRun,
        name: "telegram-quiz", label: "Dawnbook kuis", pick: pickForDay,
        doneText: "Semua kuis dan polling Dawnbook sudah dikirim ke grup. Lihat hasilnya: bun run scripts/telegram-quiz.ts status",
      });
    }
    if (args.command === "status") {
      const state = await readState(stateDir);
      log(state ? [describeStatus(state), ...resultLines(state)].join("\n") : "belum di-init");
      return state ? 0 : 1;
    }
    return await pauseOrResume(args, stateDir, log, nowIso);
  } catch (err) {
    log(`error: ${err instanceof Error ? err.message : err}`);
    return 1;
  }
}

if (import.meta.main) main(process.argv.slice(2)).then((code) => { process.exitCode = code; });
