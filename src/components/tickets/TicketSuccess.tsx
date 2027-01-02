import { useEffect, useRef, type MouseEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { FaCalendarPlus } from "react-icons/fa6";
import { BsCheckCircleFill } from "react-icons/bs";
import { FiDownload } from "react-icons/fi";
import type { TicketDisplay } from "@/lib/tickets/types";
import { googleCalendarUrl } from "@/lib/tickets/calendar";
import { ticketGiftCardAmount } from "@/lib/tickets/promotion";
import TicketCard from "./TicketCard";
import styles from "./TicketSuccess.module.css";

// On phones supporting file sharing the system sheet offers Save to Files / Photos.
async function saveOnPhone(event: MouseEvent<HTMLAnchorElement>) {
  if (!navigator.canShare || !window.matchMedia("(pointer: coarse)").matches || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.currentTarget;
  if (!navigator.canShare({ files: [new File([], link.download, { type: "image/png" })] })) return;
  event.preventDefault();
  try {
    const response = await fetch(link.href, { cache: "no-store" });
    if (!response.ok) throw new Error("Receipt unavailable");
    const file = new File([await response.blob()], link.download, { type: "image/png" });
    await navigator.share({ files: [file] });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    window.location.assign(link.href);
  }
}

function CalendarMenu({ path, google }: { path: string; google: string }) {
  const calendarMenu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const menu = calendarMenu.current;
    if (!menu) return;
    function dismiss(event: Event) {
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener("click", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("click", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, []);

  return (
    <details
      ref={calendarMenu}
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary>
        <FaCalendarPlus aria-hidden />
        Add to Calendar
      </summary>
      <div>
        <a href={`${path}/calendar`} download="el-solar.ics">
          Apple Calendar / Outlook
        </a>
        <a href={google} target="_blank" rel="noreferrer">
          Google Calendar
        </a>
      </div>
    </details>
  );
}

export default function TicketSuccess({ ticket, existing }: { ticket: TicketDisplay; existing: boolean }) {
  const path = new URL(ticket.ticket_url).pathname;
  return (
    <>
      <section className={styles.night} aria-labelledby="result-title">
        <div className={styles.scene}>
          <Image fill src="/artwork/timbero/Vintage-havana-night-drive.png" sizes="(max-width: 860px) 100vw, 60vw" alt="" />
        </div>
        <div className={styles.layout}>
          <div className={styles.copy}>
            <h1 id="result-title" tabIndex={-1} className="font-heading text-light-gold flex items-center gap-3 tracking-[.14em] uppercase focus:outline-none">
              <BsCheckCircleFill aria-hidden size="1.3em" />
              {existing ? "Existing ticket" : "Ticket confirmed"}
              <span aria-hidden className="hidden text-sm min-[1001px]:inline">
                ────── ★
              </span>
            </h1>
            <p lang="es" className="font-cursive text-light-yellow">
              ¡Nos vemos en El Solar!
            </p>
            <p className="font-body text-paper">
              {existing ? (
                "You already have a ticket. Here it is!"
              ) : (
                <>
                  Check your email for a copy of your ticket.
                  <br />
                  Save it now for easy check-in at the door.
                </>
              )}
            </p>
          </div>
          <div className={styles.stub}>
            <TicketCard ticket={ticket} />
          </div>
          <div className={styles.actions}>
            <a href={`${path}/receipt`} onClick={saveOnPhone} download="el-solar-ticket.png" className={styles.save}>
              <FiDownload aria-hidden />
              Save Ticket
            </a>
            <CalendarMenu path={path} google={googleCalendarUrl(ticket)} />
            <Link
              className="font-cursive hover:bg-paper hover:text-dark-primary inline-flex items-center gap-2 border-b-2 border-current text-[clamp(18px,5vw,24px)] leading-tight font-normal min-[1001px]:hidden"
              href="/"
            >
              <span aria-hidden="true" className="font-sans">
                ←
              </span>{" "}
              Back to Home
            </Link>
          </div>
        </div>
      </section>
      {ticket.gift_card_included && ticket.amount_cents > 0 && (
        <aside className="bg-paper text-navy mobile:gap-4 border-accent-gold flex items-center justify-center gap-7 border-y-4 border-double px-5 py-6">
          <Image src="/artwork/timbero/Midnight-Havana Son-Gift-Card.png" width={110} height={79} alt="" className="mobile:w-19 -rotate-6 rounded-sm drop-shadow-[3px_3px_2px_var(--color-navy)]" />
          <div>
            <h2 className="mobile:text-base font-serif text-2xl">Your {ticketGiftCardAmount} Guantanamera Gift Card</h2>
            <p className="font-body mobile:text-sm text-lg">Guantanamera will text you a separate code. Show it to your server for food or drinks!</p>
          </div>
        </aside>
      )}
    </>
  );
}
