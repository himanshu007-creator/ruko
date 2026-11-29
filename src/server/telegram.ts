import "server-only";
import { config } from "./config";

// Family alert through the Telegram Bot API. Without TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID
// the app still shows the alert preview on screen and reports "key not set".
// The caller number goes to the family only; it is never logged.

export type SendResult = { sent: true } | { sent: false; reason: "key_not_set" | "failed" };

const recent: number[] = [];

export async function sendTelegram(text: string): Promise<SendResult> {
  if (!config.telegramToken || !config.telegramChatId) return { sent: false, reason: "key_not_set" };
  // A maximum of 10 alerts per hour for this family chat.
  const now = Date.now();
  while (recent.length && now - recent[0] > 3_600_000) recent.shift();
  if (recent.length >= 10) return { sent: false, reason: "failed" };
  try {
    const res = await fetch(`https://api.telegram.org/bot${config.telegramToken}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: config.telegramChatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return { sent: false, reason: "failed" };
    recent.push(now);
    return { sent: true };
  } catch {
    return { sent: false, reason: "failed" };
  }
}
