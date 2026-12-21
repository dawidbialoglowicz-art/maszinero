import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type Mail = { to: string; subject: string; text: string; html: string };

export class MailNotConfiguredError extends Error {
  constructor() {
    super("Wysyłka e-maili nie jest skonfigurowana (RESEND_API_KEY)");
  }
}

/** Czy serwis potrafi wysłać e-mail (Resend, katalog testowy albo tryb deweloperski). */
export function mailConfigured() {
  return Boolean(process.env.RESEND_API_KEY || process.env.MAIL_OUTBOX_DIR || process.env.NODE_ENV !== "production");
}

/**
 * Wysyła e-mail przez API Resend (https://resend.com). Bez klucza:
 * - z MAIL_OUTBOX_DIR zapisuje wiadomość jako plik JSON (testy end-to-end),
 * - lokalnie (poza produkcją) wypisuje ją w konsoli serwera.
 */
export async function sendMail(mail: Mail) {
  const key = process.env.RESEND_API_KEY;
  if (key) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_FROM ?? "Maszinero.pl <no-reply@maszinero.pl>",
        to: [mail.to],
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Resend: ${res.status} ${await res.text().catch(() => "")}`.slice(0, 500));
    return;
  }
  const outbox = process.env.MAIL_OUTBOX_DIR;
  if (outbox) {
    await mkdir(outbox, { recursive: true });
    const file = path.join(outbox, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`);
    await writeFile(file, JSON.stringify(mail, null, 2));
    return;
  }
  if (process.env.NODE_ENV !== "production") {
    console.info(`\n[e-mail do ${mail.to}] ${mail.subject}\n${mail.text}\n`);
    return;
  }
  throw new MailNotConfiguredError();
}

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function siteUrl() {
  return (process.env.SITE_URL ?? "https://maszinero.pl").replace(/\/+$/, "");
}
