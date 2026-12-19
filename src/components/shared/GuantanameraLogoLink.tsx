import Link from "next/link";
import Image from "next/image";

export const GuantanameraLogoLink = ({ styling, footer = false }: { styling?: string; footer?: boolean }) => {
  return (
    <div className={footer ? "tablet:mt-5 tablet:pb-0 flex items-start pb-2" : "narrow:flex-col flex items-center"}>
      <p
        className={
          footer
            ? "mobile:text-sm z-1 mr-[-0.5em] pt-[0.5em] text-[clamp(12px,1.75vw,28px)] leading-none font-semibold uppercase"
            : "narrow:text-[12px] text-navy font-body mobile:text-[15px] mr-2 leading-tight font-bold uppercase"
        }
      >
        Venue & <br /> Sponsor{" "}
      </p>
      <Link href={"https://guantanamerany.com/"} target="_blank" rel="noopener noreferrer" className={footer ? "mobile:w-22 w-[min(13.5vw,216px)]" : "mobile:w-22"}>
        <Image
          src={footer ? "/artwork/guantanamera_logo_this.png" : "/artwork/timbero/guanta_logo1.png"}
          alt={"Guantanamera Cuban Bar & Restaurant"}
          className={footer ? "h-auto w-full filter-[brightness(1.8)_hue-rotate(12deg)]" : styling}
          width={footer ? 1236 : 120}
          height={footer ? 1029 : 120}
          sizes={footer ? "(max-width: 640px) 88px, (max-width: 1600px) 13.5vw, 216px" : "(max-width: 640px) 106px, 176px"}
          preload={!footer}
        />
      </Link>
    </div>
  );
};
