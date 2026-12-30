"use client";

import Image from "next/image";
import { outlinedButtonStyle } from "@/components/shared/button-styles";

export default function HeroCta({ price, doorPrice }: { price?: string; doorPrice?: string }) {
  const ticketed = price !== undefined;

  function goToForm() {
    const section = document.querySelector(ticketed ? "#ticket-purchase" : 'section[aria-labelledby="rsvp-title"]');
    if (!section) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "start" });
    const fields = section.querySelectorAll<HTMLElement>("input:enabled, select:enabled, textarea:enabled");
    const first = Array.from(fields).find((field) => field.tabIndex >= 0 && field.getClientRects().length && !field.closest('[aria-hidden="true"], [inert]'));
    first?.focus({ preventScroll: true });
  }

  return (
    <>
      <button
        type="button"
        className={`${outlinedButtonStyle} tablet:text-[clamp(1.25rem,2.7vw,1.625rem)] tablet:ring-5 mobile:drop-shadow-[4px_4px_0_var(--color-navy)] mobile:mb-1 mt-[calc(var(--space-before-cta)-var(--heading-bottom-padding,0rem))] mb-2.5 inline-flex min-h-11 max-w-[calc(100%-2rem)] items-center justify-center gap-[0.45em] px-[0.6em] py-1 text-[clamp(1rem,2vw,1.875rem)] leading-tight tracking-wide drop-shadow-[5px_5px_0_var(--color-navy)] focus-visible:outline-offset-10 max-[561px]:text-[clamp(1rem,5vw,1.375rem)]`}
        onClick={goToForm}
      >
        {ticketed ? (
          <>
            <Image src="/artwork/timbero/ticket_gold.png" alt="" width={123} height={83} className="h-[1em] w-auto shrink-0" />
            <span>Get My Ticket</span> <span aria-hidden="true"> | </span> <span>{price}</span>
          </>
        ) : (
          "Reserve My Spot"
        )}
      </button>
      {ticketed && doorPrice && <p className="mobile:text-[1em] mobile:mt-1 text-dark-grey font-serif text-[1.3em] font-semibold tracking-tight">{doorPrice} at the door via Venmo, Zelle or Cash</p>}
    </>
  );
}
