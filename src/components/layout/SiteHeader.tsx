import Link from "next/link";
import { RSVP_OPEN } from "@/lib/rsvp/rsvp-config";
import { buttonStyle } from "@/components/shared/button-styles";
import { ElSolarLogoLink } from "@/components/shared/ElSolarLogoLink";
import { GuantanameraLogoLink } from "@/components/shared/GuantanameraLogoLink";

export default function SiteHeader({ ticketPage = false, ticketed = false, showEventCta = false }: { ticketPage?: boolean; ticketed?: boolean; showEventCta?: boolean }) {
  let cta = "Tonight’s event";
  if (RSVP_OPEN) {
    cta = "RSVP";
  }
  if (ticketed) {
    cta = "Get Tickets!";
  }
  return (
    <header className="mobile:min-h-22.75 mobile:py-3.5 mobile:pr-2 mobile:pl-29 mobile:gap-1 tablet:pl-50 tablet:pr-8 relative z-3 flex min-h-25.5 items-center justify-between gap-7 py-2 pr-13 pl-58">
      {/* A full navigation also resets the in-page result. */}
      <ElSolarLogoLink />
      <p className="font-heading text-navy mobile:text-[16px] narrow:text-[14px] text-[26px] leading-[1.05] uppercase min-[641px]:max-[680px]:text-[21px]" lang="es">
        <span className="text-primary mobile:mt-1.25 mobile:mr-2 mobile:text-[16px] tablet:text-[20px] float-left mt-1.5 mr-3.5 text-[30px]" aria-hidden="true">
          ★
        </span>{" "}
        Más que un placer,
        <br />
        un solar.
      </p>
      <div className="mobile:gap-1 flex shrink-0 items-center gap-4 min-[641px]:max-[768px]:gap-2">
        {ticketPage && (
          <Link href="/" className="text-navy border-primary/50 hover:text-dark-primary mr-5 hidden border-r-2 py-2 pr-8 min-[1001px]:block">
            <span className="font-heading inline-flex items-center gap-2 border-b-2 border-current text-[20px] leading-tight font-bold uppercase">
              <span aria-hidden="true" className="font-sans">
                ←
              </span>{" "}
              Back to Home
            </span>
          </Link>
        )}
        <GuantanameraLogoLink styling={"filter-[brightness(0.34)_sepia(1)_saturate(26.36)_hue-rotate(-21.15deg)_brightness(0.44)_contrast(1.26)]"} />
        {showEventCta && (
          <a
            href={ticketed ? "#ticket-purchase" : "#rsvp-title"}
            className={`${buttonStyle} mobile:hidden inline-flex min-h-11 items-center px-7 py-2 text-[23px] uppercase hover:[--print-color:var(--color-primary-hover)] min-[641px]:max-[768px]:px-3 min-[641px]:max-[768px]:text-[19px] ${ticketed ? "[[data-payment-page]:has(#result-title)_&]:hidden" : ""}`}
          >
            {cta}
          </a>
        )}
      </div>
    </header>
  );
}
