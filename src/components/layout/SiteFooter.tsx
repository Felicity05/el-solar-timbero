import Image from "next/image";
import InstagramLink from "@/components/shared/InstagramLink";
import { GuantanameraLogoLink } from "@/components/shared/GuantanameraLogoLink";
import { ElSolarLogoLink } from "@/components/shared/ElSolarLogoLink";

export default function SiteFooter() {
  return (
    <>
      <div aria-hidden="true" className="pb-2">
        <div className="bg-dark-primary h-1" />
      </div>
      <footer className="font-body text-gold bg-[#072232] pb-3">
        <div className="border-b-4 border-current">
          <div className="mobile:grid-cols-1 mobile:gap-4 mobile:px-5 mobile:pt-4 grid grid-cols-[37fr_34fr_29fr] items-center px-[2%]">
            <div className="mobile:py-0 flex items-center justify-center gap-2 py-3 min-[960px]:gap-5 min-[960px]:py-0 min-[1601px]:justify-start">
              <ElSolarLogoLink className="mobile:w-23 w-[min(11.25vw,180px)] shrink-0" />
              <div className="mobile:text-sm max-w-[17em] text-[clamp(13px,1.7vw,16px)] leading-[1.2] min-[960px]:pt-5 min-[960px]:text-[clamp(16px,1.35vw,22px)]">
                <p className="mobile:text-[1.5em] mb-1 text-[1.25em] leading-tight font-semibold uppercase min-[960px]:text-[1.5em]">El Solar Timbero</p>
                <p>We are an independent Cuban dance community in NYC.</p>
                <p>Guantanamera sponsors our Cuban Night Socials.</p>
              </div>
            </div>
            <div className="mobile:grid mobile:grid-cols-[1fr_auto] mobile:items-center mobile:gap-2 contents">
              <div className="mobile:text-base tablet:pt-0 pt-3 text-center text-[clamp(13px,1.9vw,17px)] leading-tight font-semibold uppercase min-[960px]:pb-6 min-[960px]:text-[min(1.72vw,28px)]">
                <InstagramLink footer />
                <p className="mobile:pb-1 mobile:text-left mobile:w-full inline-flex" lang="es">
                  ¡Más que un placer, <br /> un solar!
                </p>
              </div>
              <div className="mobile:justify-center flex items-end justify-end gap-2 self-center min-[960px]:gap-4 min-[960px]:pt-[min(2vw,32px)] max-[420px]:[&>div]:flex-col max-[420px]:[&>div]:items-center">
                <GuantanameraLogoLink footer />
                <Image
                  src="/artwork/footer-palm-pair.png"
                  alt=""
                  width={1055}
                  height={1491}
                  sizes="(max-width: 640px) 56px, (max-width: 1600px) 8vw, 128px"
                  className="mobile:w-14 tablet:translate-y-[7%] mobile:translate-y-[5.5%] h-auto w-[min(8vw,128px)] translate-y-[6%]"
                />
              </div>
            </div>
          </div>
        </div>
        <p className="mobile:text-[10px] mobile:tracking-[.04em] mobile:pt-2 tablet:text-[12px] w-full pt-3 text-center text-[15px] tracking-[.13em] uppercase">
          New York, NY
          <span className="px-3" aria-hidden="true">
            ★
          </span>
          Música · Baile · Comunidad
        </p>
        <p className={"mobile:text-[10px] mobile:tracking-[.04em] tablet:text-[12px] w-full text-center text-[15px] tracking-[.13em]"}>
          <span className={"uppercase"}>Made with Love</span> © 2026 v 1.9
        </p>
      </footer>
    </>
  );
}
