import "server-only";
import nodemailer, { type SendMailOptions } from "nodemailer";
import { renderReceipt } from "./render-receipt";
import { receipt } from "./receipt";
import { z } from "zod";
import { ticketRpc, ticketFailure } from "./server";
import { ticketUrl } from "./config";

const emailTicketSchema = z.object({
  recipient: z.email(),
  ticket_token: z.string().regex(/^[a-f0-9]{64}$/),
  ticket_code: z.string(),
  event_name: z.string(),
  event_date: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
  timezone: z.string(),
  venue_name: z.string(),
  venue_address: z.string(),
  ticket_type: z.string(),
  amount_cents: z.number().int().nonnegative(),
  currency: z.literal("usd"),
});
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);

export async function ticketEmailMessage(input: unknown, from: string | { name: string; address: string }): Promise<SendMailOptions> {
  const ticket = emailTicketSchema.parse(input);
  // The very same canonical URL/token used by the website, never another credential.
  const display = { ...ticket, ticket_url: ticketUrl(ticket.ticket_token) };
  const { url } = receipt(display);
  const href = escapeHtml(url);
  const complimentary = ticket.amount_cents === 0;
  const confirmation = complimentary ? "Your complimentary ticket is confirmed." : "Your ticket purchase is confirmed.";
  return {
    from: typeof from === "string" ? { name: "El Solar Timbero", address: from } : from,
    to: { address: ticket.recipient, name: "" },
    subject: "Your El Solar Timbero Ticket 🎟️",
    text: [
      "El Solar Timbero",
      `You're in! ${confirmation}`,
      "Present this QR code at the door.",
      "Each ticket is valid for one admission.",
      "Save this email or screenshot your ticket.",
      "All ticket sales are final and non-refundable.",
      `OPEN YOUR TICKET: ${url}`,
    ].join("\n\n"),
    html: `<div style="background:#0c303b;color:#f3e3bd;padding:28px;font-family:Georgia,serif;text-align:center;max-width:600px;margin:auto;border:1px solid #9a8266">
<h1 style="color:#f8d085">El Solar Timbero</h1><h2>You're in!</h2><p>${confirmation}</p>
<a href="${href}" style="display:block;max-width:434px;margin:24px auto"><img src="cid:ticket-qr@elsolartimbero" width="434" alt="Open your admission ticket and QR code" style="display:block;width:100%;height:auto;border:0" /></a>
<div style="background-color:#f3e3bd;color:#0c303b;padding:12px 16px">
<p>Present this QR code at the door.</p>
<p>Each ticket is valid for <strong style="color:#790503">one admission.</strong></p>
<p>Save this email or screenshot your ticket.</p>
<p><a href="${href}" style="display:inline-block;background-color:#0c303b;color:#f8d085;padding:12px 20px;font-size:24px;font-weight:bold;text-decoration:underline">OPEN YOUR TICKET</a></p>
<p><strong style="color:#790503">All ticket sales are final and non-refundable.</strong></p>
</div></div>`,
    attachments: [
      {
        filename: "el-solar-ticket.png",
        content: await renderReceipt(display),
        contentType: "image/png",
        cid: "ticket-qr@elsolartimbero",
        contentDisposition: "inline",
      },
    ],
    disableFileAccess: true,
    disableUrlAccess: true,
  };
}

export function ticketEmailFrom(user: string, configured?: string) {
  const address = z.email().parse(user);
  const value = configured?.trim();
  if (!value) {
    return { name: "El Solar Timbero", address };
  }
  if (/[\r\n]/.test(value)) {
    throw new Error("Invalid email sender");
  }
  if (z.email().safeParse(value).success) {
    return { name: "El Solar Timbero", address: value };
  }
  const named = value.match(/^([^<>]+)<([^<>]+)>$/);
  if (named) {
    return { name: named[1].trim(), address: z.email().parse(named[2].trim()) };
  }
  if (/[<>@]/.test(value)) {
    throw new Error("Invalid email sender");
  }
  return { name: value, address };
}

export function gmailSender() {
  const user = z.email().parse(process.env.GMAIL_USER?.trim());
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  if (!pass) {
    throw new Error("Gmail App Password missing");
  }
  const from = ticketEmailFrom(user, process.env.TICKET_EMAIL_FROM);
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    logger: false,
    debug: false,
  });
  return { from, send: (message: SendMailOptions) => transport.sendMail(message) };
}

// Invoked after committed webhook fulfillment or an authenticated complimentary grant. SMTP is deliberately
// outside the payment transaction. No automatic claim expiry/retry after ambiguity.
export async function deliverTicketEmail(orderId: string, intentId: string | null, sender = gmailSender) {
  let operation = "email.configuration";
  try {
    const { from, send } = sender(); // Missing configuration does not consume a claim.
    operation = "email.claim";
    const ticket =
      intentId === null ? await ticketRpc("claim_complimentary_ticket_email", { p_order_id: orderId }) : await ticketRpc("claim_ticket_email", { p_order_id: orderId, p_intent_id: intentId });
    if (!ticket) {
      return "already_attempted" as const;
    }
    operation = "email.send";
    const result = await send(await ticketEmailMessage(ticket, from));
    if (!result.accepted?.length || result.rejected?.length) {
      throw new Error("SMTP did not accept recipient");
    }
    operation = "email.record";
    if ((await ticketRpc("mark_ticket_email_sent", { p_order_id: orderId })) !== true) {
      throw new Error("Email acceptance not recorded");
    }
    return "sent" as const;
  } catch (error) {
    // Never log SMTP error messages: they may contain recipient/credentials.
    ticketFailure(operation, error);
    return "unconfirmed" as const;
  }
}
