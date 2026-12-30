/**
 * Telegram polls of the guarded broadcast run (GEMINI.md section 28): send one
 * quiz or poll, and close an old one to learn how many people voted.
 */
import { TelegramRefusal, callTelegram, messageIdOf } from "../announce-new-books";
import type { BroadcastState, QueueItem, SentItem } from "./state";

export const POLL_OPEN_MS = 3 * 86_400_000;

function keyboard(item: QueueItem) {
  return item.poll?.button ? { reply_markup: { inline_keyboard: [[item.poll.button]] } } : {};
}

export async function sendPoll(token: string, chatId: string, item: QueueItem, fetchImpl: typeof fetch): Promise<number | null> {
  const poll = item.poll!;
  const payload: Record<string, unknown> = {
    chat_id: chatId,
    type: poll.kind === "quiz" ? "quiz" : "regular",
    is_anonymous: true,
    question: poll.question,
    options: poll.options.map((text) => ({ text })),
    ...keyboard(item),
  };
  if (poll.kind === "quiz") {
    payload.correct_option_ids = [poll.correct];
    payload.explanation = poll.explanation;
  } else payload.allows_multiple_answers = poll.multiple ?? false;
  return messageIdOf(await callTelegram(token, "sendPoll", payload, fetchImpl));
}

export function duePoll(state: BroadcastState, nowMs: number): SentItem | undefined {
  const polls = new Set(state.queue.filter((q) => q.poll).map((q) => q.slug));
  return state.sent.find(
    (s) => polls.has(s.slug) && s.messageId !== null && s.voters === undefined && nowMs - Date.parse(s.at) >= POLL_OPEN_MS,
  );
}

/** The number of voters, or null when this poll can no longer be closed; any other failure throws, so a later run tries again. */
export async function closePoll(
  token: string,
  chatId: string,
  messageId: number,
  item: QueueItem,
  fetchImpl: typeof fetch,
): Promise<number | null> {
  try {
    const result = await callTelegram(token, "stopPoll", { chat_id: chatId, message_id: messageId, ...keyboard(item) }, fetchImpl);
    return typeof result.total_voter_count === "number" ? result.total_voter_count : null;
  } catch (err) {
    if (err instanceof TelegramRefusal) return null;
    throw err;
  }
}
