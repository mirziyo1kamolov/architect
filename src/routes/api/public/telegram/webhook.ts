import { createFileRoute } from "@tanstack/react-router";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/telegram";

async function deriveSecret(key: string): Promise<string> {
  const buf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`telegram-webhook:${key}`),
  );
  let bin = "";
  for (const b of new Uint8Array(buf)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function sendMessage(chatId: number, text: string) {
  const res = await fetch(`${GATEWAY_URL}/sendMessage`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env['LOVABLE_API_KEY']}`,
      "X-Connection-Api-Key": process.env['TELEGRAM_API_KEY']!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  });
  if (!res.ok) console.error(`sendMessage failed [${res.status}]: ${await res.text()}`);
}

export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env['TELEGRAM_API_KEY'];
        if (!key || !process.env['LOVABLE_API_KEY']) {
          return new Response("Not configured", { status: 500 });
        }
        const actual = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
        if (!safeEqual(actual, await deriveSecret(key))) {
          return new Response("Unauthorized", { status: 401 });
        }

        const update = await request.json().catch(() => null);
        const msg = update?.message;
        const chatId = msg?.chat?.id;
        if (typeof chatId !== "number") return Response.json({ ok: true });

        const text: string = typeof msg.text === "string" ? msg.text.trim() : "";
        const name: string = msg.from?.first_name ?? "";

        if (text.startsWith("/start")) {
          await sendMessage(
            chatId,
            `Assalomu alaykum${name ? ", " + name : ""}! 👋\n\nMen <b>Arxtech Bot</b>man. Hozircha sinov rejimida ishlayapman.\n\n/help — buyruqlar ro'yxati`,
          );
        } else if (text.startsWith("/help")) {
          await sendMessage(chatId, "Buyruqlar:\n/start — boshlash\n/help — yordam");
        } else {
          await sendMessage(chatId, "Xabaringiz qabul qilindi. Hozircha faqat /start va /help buyruqlari ishlaydi.");
        }
        return Response.json({ ok: true });
      },
    },
  },
});
