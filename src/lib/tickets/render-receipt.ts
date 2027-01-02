import "server-only";
import { create, type Font } from "fontkit";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import QRCode from "qrcode";
import { receipt } from "./receipt";
import type { TicketDisplay } from "./types";

const navy = "#0c303b",
  paper = "#f3e3bd",
  red = "#962719";
async function artwork() {
  const [title, body, logo, havana] = await Promise.all([
    readFile(`${process.cwd()}/node_modules/@fontsource/orelega-one/files/orelega-one-latin-400-normal.woff2`),
    readFile(`${process.cwd()}/node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2`),
    sharp(`${process.cwd()}/public/artwork/timbero/el_solar_timbero_logo.png`).resize(492, 164, { fit: "contain", background: "transparent" }).png().toBuffer(),
    sharp(`${process.cwd()}/public/artwork/homepage-havana-scene-v2.png`).resize(868, 356, { position: "bottom" }).png().toBuffer(),
  ]);
  return { title: create(title) as Font, body: create(body) as Font, logo, havana };
}
let assets: ReturnType<typeof artwork> | undefined;

// Draw outlines from local fonts. No customer or event strings are interpolated into SVG markup.
function line(font: Font, text: string, y: number, { size, color = navy }: { size: number; color?: string }) {
  const run = font.layout(text);
  const scale = Math.min(size / font.unitsPerEm, 792 / run.advanceWidth);
  let x = 0;
  const paths = run.glyphs.map((glyph, i) => {
    const pos = run.positions[i];
    const d = glyph.path.toSVG();
    const path = d ? `<path transform="translate(${x + pos.xOffset} ${pos.yOffset})" d="${d}"/>` : "";
    x += pos.xAdvance;
    return path;
  });
  return `<g fill="${color}" transform="translate(${434 - (run.advanceWidth * scale) / 2} ${y}) scale(${scale} ${-scale})">${paths.join("")}</g>`;
}

export async function renderReceipt(ticket: TicketDisplay) {
  const { title, body, logo, havana } = await (assets ??= artwork().catch((error) => {
    assets = undefined;
    throw error;
  }));
  const { date, hours, price, url } = receipt(ticket);
  const modules = QRCode.create(url, { errorCorrectionLevel: "M" }).modules.size;
  const qr = await QRCode.toBuffer(url, { margin: 4, scale: Math.floor(520 / (modules + 8)), errorCorrectionLevel: "M", color: { dark: navy, light: paper } });
  const width = (await sharp(qr).metadata()).width;
  const teeth = "l-19 -18 -19 18 ".repeat(22);
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="868" height="1280">
 <defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="${paper}" stop-opacity="0.1"/><stop offset="1" stop-color="${paper}"/></linearGradient></defs>
 <path fill="${paper}" d="M0 0H868V436a24 24 0 0 0 0 48V1280H853${teeth}H0V484a24 24 0 0 0 0 -48Z"/>
 <image width="868" height="356" href="data:image/png;base64,${havana.toString("base64")}"/>
 <rect width="868" height="356" fill="url(#fade)"/>
 ${line(title, ticket.event_name, 258, { size: 72 })}
 ${line(body, `${date}   •   ${hours}`.toUpperCase(), 320, { size: 36, color: red })}
 ${line(body, ticket.venue_name, 380, { size: 42 })}
 ${line(body, ticket.venue_address, 422, { size: 34 })}
 <path d="M36 460H832M36 1158H832" stroke="#b88636" stroke-width="2" stroke-dasharray="11 8"/>
 ${line(body, "SHOW AT THE DOOR", 530, { size: 38, color: red })}
 ${line(body, ticket.ticket_code, 1125, { size: 36 })}
 ${line(body, `Admit one     •     ${ticket.ticket_type}     •     ${price}`.toUpperCase(), 1224, { size: 36, color: red })}
 </svg>`);
  return sharp(svg)
    .composite([
      { input: logo, left: 188, top: 22 },
      { input: qr, left: Math.floor((868 - width) / 2), top: Math.floor(810 - width / 2) },
    ])
    .png()
    .toBuffer();
}
