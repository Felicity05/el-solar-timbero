import { readTicket, ticketFailure } from "@/lib/tickets/server";
import { renderReceipt } from "@/lib/tickets/render-receipt";
import { calendarFile } from "@/lib/tickets/calendar";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string; asset: string }> }) {
  const { token, asset } = await params;
  if (asset !== "receipt" && asset !== "calendar") return new Response(null, { status: 404 });
  try {
    const ticket = await readTicket(token);
    if (!ticket) return new Response(null, { status: 404 });
    const png = asset === "receipt";
    return new Response(png ? new Uint8Array(await renderReceipt(ticket)) : calendarFile(ticket), {
      headers: {
        "Content-Type": png ? "image/png" : "text/calendar; charset=utf-8",
        "Content-Disposition": png ? 'attachment; filename="el-solar-ticket.png"' : 'attachment; filename="el-solar.ics"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    ticketFailure("ticket.download", error);
    return new Response("Download temporarily unavailable. Please return to your ticket and try again.", { status: 503 });
  }
}
