import Image from "next/image";
import Link from "next/link";
import { RSVP_OPEN } from "@/lib/rsvp/rsvp-config";
import { buttonStyle } from "@/components/shared/button-styles";

export default function SiteHeader({ ticketed = false, showEventCta = false }: { ticketed?: boolean; showEventCta?: boolean }) {
  let cta = "Tonight’s event";
  if (RSVP_OPEN) {
    cta = "RSVP";
  }
  if (ticketed) {
    cta = "Get Tickets!";
  }
  return (
    <header className="tablet:pr-7.5 tablet:pl-53.5 mobile:min-h-22.75 mobile:py-3.5 mobile:pr-3 mobile:pl-32.5 mobile:gap-2 relative z-3 flex min-h-29.5 items-center justify-between gap-7 py-3 pr-14.5 pl-63">
      {/* A full navigation also resets the in-page result. */}
      <Link href="/" aria-label="El Solar Timbero home" className="tablet:left-6.25 tablet:w-40 mobile:top-1.75 mobile:left-4.75 mobile:w-23 absolute top-2.25 left-11.25 z-3 w-44 -rotate-5">
        <Image
          className="h-auto w-full"
          src="/artwork/el-solar-logo-transparent.png"
          alt="El Solar Timbero — música, baile, comunidad"
          width={180}
          height={180}
          sizes="(max-width: 640px) 106px, 176px"
          preload
        />
      </Link>
      <p className="font-heading text-navy mobile:text-[16px] narrow:text-[14px] text-[26px] leading-[1.05] uppercase" lang="es">
        <span className="text-primary mobile:mt-1.25 mobile:mr-2 mobile:text-[16px] tablet:text-[20px] float-left mt-1.5 mr-3.5 text-[30px]" aria-hidden="true">
          ★
        </span>{" "}
        Más que un placer,
        <br />
        un solar.
      </p>
      <div className="mobile:gap-2 flex shrink-0 items-center gap-4">
        <div className={"flex items-center"}>
          <p className={"text-navy font-body mobile:text-[15px] mr-2 leading-tight font-bold uppercase"}>
            Venue & <br /> Sponsor{" "}
          </p>
          <Link href={"https://guantanamerany.com/"} target="_blank" rel="noopener noreferrer" className="mobile:w-22">
            <Image
              src={"/artwork/timbero/guanta_logo1.png"}
              alt={"Guantanamera Cuban Bar & Restaurant"}
              className={"filter-[brightness(0.34)_sepia(1)_saturate(26.36)_hue-rotate(-21.15deg)_brightness(0.44)_contrast(1.26)]"}
              width={120}
              height={120}
              sizes="(max-width: 640px) 106px, 176px"
              preload
            />
          </Link>
        </div>
        {showEventCta && (
          <a href={ticketed ? "#ticket-purchase" : "#rsvp-title"} className={`${buttonStyle} mobile:hidden uppercase ${ticketed ? "[[data-payment-page]:has(#result-title)_&]:hidden" : ""}`}>
            {cta}
          </a>
        )}
      </div>
    </header>
  );
}
