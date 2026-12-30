/**
 * One guarded run of the old-book broadcast (GEMINI.md section 28): at most one
 * old Dawnbook book per WIB day goes to the Telegram group, between 19.00 and
 * 21.59 WIB, after its link answers 200.
 *
 * Every brake returns before the send. The state records `inFlight` before the
 * Telegram call, so a crash or an unclear reply turns into a pause that a human
 * resolves with `resume --sent` or `resume --not-sent`, never into a duplicate.
 * With `dryRun` the run writes no state, sends no notification and posts nothing.
 * A link check that gets no HTTP answer at all (the network is not up yet after
 * a resume) is tried once more after NETWORK_RETRY_MS; the send is never retried.
 *
 * The group quiz (scripts/telegram-quiz.ts) uses the same run with its own state,
 * names and choice of the next item. Each run closes at most one poll that has been
 * open for three days, which keeps the whole run under the unit's 120 s.
 */
import { sendMessage } from "../announce-new-books";
import { closePoll, duePoll, sendPoll } from "./poll";
import {
  acquireLock,
  readState,
  readTelegramEnv,
  wibClock,
  writeState,
  type BroadcastState,
  type QueueItem,
} from "./state";

export const WINDOW_FIRST_HOUR = 19;
export const WINDOW_LAST_HOUR = 21;
export const NETWORK_RETRY_MS = 30_000;
// 20 s poll close, 20 s link check, 30 s wait, 20 s link check and 20 s send stay under the
// unit's TimeoutStartSec=120.
const LINK_TIMEOUT_MS = 20_000;

export interface RunDeps {
  stateDir: string;
  envFile: string;
  now: () => number;
  fetch: typeof fetch;
  notify: (text: string) => void;
  log: (text: string) => void;
  dryRun?: boolean;
  sleep?: (ms: number) => Promise<void>;
  name?: string;
  label?: string;
  doneText?: string;
  pick?: (state: BroadcastState, nowMs: number) => QueueItem | undefined;
}

const DEFAULT_LABEL = "Dawnbook broadcast";

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function nextItem(state: BroadcastState): QueueItem | undefined {
  const sent = new Set(state.sent.map((s) => s.slug));
  return state.queue.find((q) => !sent.has(q.slug));
}

async function linkStatus(deps: RunDeps, say: (text: string) => void, url: string): Promise<number | string> {
  const get = () =>
    deps.fetch(url, { method: "GET", redirect: "manual", signal: AbortSignal.timeout(LINK_TIMEOUT_MS) });
  try {
    return (await get()).status;
  } catch (err) {
    say(`link check failed (${messageOf(err)}); retrying once in ${NETWORK_RETRY_MS / 1000} s`);
  }
  await (deps.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms))))(NETWORK_RETRY_MS);
  try {
    return (await get()).status;
  } catch (err) {
    return messageOf(err);
  }
}

export async function runOnce(deps: RunDeps): Promise<number> {
  const say = (text: string) => deps.log(`${deps.name ?? "broadcast-old-books"}: ${text}`);
  const secret = { token: "" };
  const redact = (text: string) => (secret.token ? text.split(secret.token).join("<token>") : text);
  let release: (() => void) | null = null;
  try {
    release = acquireLock(deps.stateDir);
    if (!release) {
      say("another run holds the lock");
      return 0;
    }
    return await guardedRun(deps, say, secret);
  } catch (err) {
    const message = redact(messageOf(err));
    say(`unexpected error: ${message}`);
    if (!deps.dryRun) deps.notify(`${deps.label ?? DEFAULT_LABEL} gagal: ${message}`);
    return 1;
  } finally {
    release?.();
  }
}

function inWindow(hour: number): boolean {
  return hour >= WINDOW_FIRST_HOUR && hour <= WINDOW_LAST_HOUR;
}

async function closeDuePoll(
  deps: RunDeps,
  say: (text: string) => void,
  secret: { token: string },
  state: BroadcastState,
): Promise<BroadcastState> {
  const due = duePoll(state, deps.now());
  if (!due) return state;
  const { token, chatId } = await readTelegramEnv(deps.envFile);
  if (!token || !chatId) return state;
  secret.token = token;
  try {
    const voters = await closePoll(token, chatId, due.messageId!, state.queue.find((q) => q.slug === due.slug)!, deps.fetch);
    const next = { ...state, sent: state.sent.map((s) => (s === due ? { ...s, voters } : s)) };
    await writeState(deps.stateDir, next);
    say(voters === null ? `Telegram refused to close ${due.slug}` : `closed ${due.slug}: ${voters} voters`);
    return next;
  } catch (err) {
    say(`could not close ${due.slug}: ${messageOf(err).split(token).join("<token>")}`);
    return state;
  }
}

async function guardedRun(deps: RunDeps, say: (text: string) => void, secret: { token: string }): Promise<number> {
  const { stateDir, dryRun } = deps;
  const label = deps.label ?? DEFAULT_LABEL;
  const nowIso = () => new Date(deps.now()).toISOString();
  const alert = (text: string) => {
    say(`${dryRun ? "would notify" : "notify"}: ${text}`);
    if (!dryRun) deps.notify(text);
  };
  const save = async (next: BroadcastState) => {
    if (!dryRun) await writeState(stateDir, next);
  };

  let state = await readState(stateDir);
  if (!state) {
    alert(`${label} belum di-init. Jalankan: bun run scripts/${deps.name ?? "broadcast-old-books"}.ts init`);
    return 1;
  }
  if (state.paused) {
    say(`paused: ${state.paused.reason}`);
    return 0;
  }
  if (state.inFlight) {
    const slug = state.inFlight.slug;
    await save({ ...state, inFlight: null, paused: { reason: "status kirim tidak pasti", at: state.inFlight.at, attempt: slug } });
    alert(`${label} di-pause: status kirim ${slug} tidak pasti. Cek grup, lalu resume --sent atau --not-sent.`);
    return 1;
  }

  const today = wibClock(deps.now());
  if (!inWindow(today.hour)) {
    say(`outside the window (WIB hour ${today.hour})`);
    return 0;
  }
  if (!dryRun) state = await closeDuePoll(deps, say, secret, state);
  if (state.sent.some((s) => wibClock(Date.parse(s.at)).date === today.date)) {
    say(`already sent on ${today.date} WIB`);
    return 0;
  }

  if (!nextItem(state)) {
    if (state.doneNotifiedAt) {
      say("everything has been sent");
      return 0;
    }
    await save({ ...state, doneNotifiedAt: nowIso() });
    alert(deps.doneText ?? "Semua buku lama Dawnbook sudah dikirim ke grup. Broadcast berhenti.");
    return 0;
  }
  const item = (deps.pick ?? nextItem)(state, deps.now());
  if (!item) {
    say("nothing planned for today");
    return 0;
  }

  const { token, chatId } = await readTelegramEnv(deps.envFile);
  if (!token || !chatId) {
    say("TELEGRAM_BOT_TOKEN or DAWNBOOK_TELEGRAM_CHAT_ID is not set; nothing sent");
    return 0;
  }
  secret.token = token;

  const status = await linkStatus(deps, say, item.url);
  if (status !== 200) {
    alert(`${label}: tautan ${item.slug} membalas ${status}, tidak dikirim.`);
    return 1;
  }
  if (dryRun) {
    say(`would send ${item.slug}:\n${item.text}`);
    return 0;
  }

  // The laptop may have slept during the link check.
  const sendClock = wibClock(deps.now());
  if (sendClock.date !== today.date || !inWindow(sendClock.hour)) {
    say("the window closed during the link check");
    return 0;
  }
  const at = nowIso();
  await writeState(stateDir, { ...state, inFlight: { slug: item.slug, at } });
  let messageId: number | null;
  try {
    messageId = item.poll
      ? await sendPoll(token, chatId, item, deps.fetch)
      : await sendMessage(token, chatId, item.text, deps.fetch);
  } catch (err) {
    const reason = messageOf(err).split(token).join("<token>");
    await writeState(stateDir, { ...state, inFlight: null, paused: { reason, at, attempt: item.slug } });
    alert(`${label} di-pause: kirim ${item.slug} gagal (${reason}). Cek grup, lalu resume --sent atau --not-sent.`);
    return 1;
  }
  await writeState(stateDir, { ...state, inFlight: null, sent: [...state.sent, { slug: item.slug, at, messageId }] });
  say(`sent ${item.slug}`);
  return 0;
}

export function applyResume(
  state: BroadcastState,
  mode: "plain" | "sent" | "not-sent",
  _nowIso: string,
): BroadcastState | string {
  const paused = state.paused;
  if (!paused) return "tidak sedang pause";
  if (paused.attempt !== null && mode === "plain") return "pakai --sent atau --not-sent";
  if (paused.attempt === null && mode !== "plain") return "tidak ada percobaan kirim; pakai resume tanpa opsi";
  const sent = [...state.sent];
  if (mode === "sent" && paused.attempt !== null) sent.push({ slug: paused.attempt, at: paused.at, messageId: null });
  return { ...state, sent, paused: null };
}

export function describeStatus(state: BroadcastState): string {
  const next = nextItem(state);
  const lines = [
    `Terkirim ${state.sent.length}/${state.queue.length}`,
    `Berikutnya: ${next ? next.text.split("\n")[0] : "selesai"}`,
  ];
  if (state.paused) lines.push(`Pause: ${state.paused.reason}`);
  return lines.join("\n");
}
