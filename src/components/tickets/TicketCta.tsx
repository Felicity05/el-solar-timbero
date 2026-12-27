"use client";
export default function TicketCta({ price }: { price: string }) {
  return (
    <button
      type="button"
      className="print-brush font-heading text-surface mobile:px-3 mobile:text-xl mt-[calc(var(--space-before-cta)-var(--heading-bottom-padding,0rem))] cursor-pointer px-8 py-4 text-3xl"
      onClick={() => {
        const section = document.getElementById("ticket-purchase");
        section?.scrollIntoView({ behavior: "smooth", block: "start" });
        section?.querySelector<HTMLInputElement>("input:not([tabindex='-1'])")?.focus({ preventScroll: true });
      }}
    >
      Get Ticket <span aria-hidden="true">|</span> <span>{price}</span>
    </button>
  );
}
