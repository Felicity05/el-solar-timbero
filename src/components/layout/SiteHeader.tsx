import { RSVP_OPEN } from "@/lib/rsvp/rsvp-config";
import { buttonStyle } from "@/components/shared/button-styles";
import { ElSolarLogoLink } from "@/components/shared/ElSolarLogoLink";
import { GuantanameraLogoLink } from "@/components/shared/GuantanameraLogoLink";

export default function SiteHeader({ ticketed = false, showEventCta = false }: { ticketed?: boolean; showEventCta?: boolean }) {
  let cta = "Tonight’s event";
  if (RSVP_OPEN) {
    cta = "RSVP";
  }
  if (ticketed) {
    cta = "Get Tickets!";
  }
  return (
    <header className="mobile:min-h-22.75 mobile:py-3.5 mobile:pr-2 mobile:pl-29 mobile:gap-1 relative z-3 flex min-h-29.5 items-center justify-between gap-7 py-3 pr-13 pl-58 min-[641px]:max-[768px]:gap-2 min-[641px]:max-[768px]:pr-2 min-[641px]:max-[768px]:pl-49 min-[768px]:max-[1001px]:pr-7.5 min-[768px]:max-[1001px]:pl-53.5">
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
        <GuantanameraLogoLink styling={"filter-[brightness(0.34)_sepia(1)_saturate(26.36)_hue-rotate(-21.15deg)_brightness(0.44)_contrast(1.26)]"} />
        {showEventCta && (
          <a
            href={ticketed ? "#ticket-purchase" : "#rsvp-title"}
            className={`print-brush font-heading text-surface mobile:hidden inline-flex min-h-11 items-center px-7 py-2 text-[23px] uppercase hover:[--print-color:var(--color-primary-hover)] min-[641px]:max-[768px]:px-3 min-[641px]:max-[768px]:text-[19px] ${ticketed ? "[[data-payment-page]:has(#result-title)_&]:hidden" : ""}`}
          >
            {cta}
          </a>
        )}
        <a
          className="group inline-flex min-h-12 items-center justify-center gap-3 text-left text-[14px] leading-[1.3]"
          aria-label="Follow El Solar Timbero on Instagram"
          href="https://www.instagram.com/el_solar_timbero/"
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none" />
          </svg>
        </a>
      </div>
    </header>
  );
}
