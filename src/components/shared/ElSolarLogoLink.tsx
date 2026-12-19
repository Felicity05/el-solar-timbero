import Link from "next/link";
import Image from "next/image";

export const ElSolarLogoLink = ({ className }: { className?: string }) => {
  return (
    <Link
      href="/"
      aria-label="El Solar Timbero home"
      className={className ?? "tablet:left-6.25 tablet:w-40 mobile:top-1.75 mobile:left-4.75 mobile:w-23 absolute top-2.25 left-11.25 z-3 w-44 -rotate-5"}
    >
      <Image
        className="h-auto w-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.5)]"
        src="/artwork/el-solar-logo-transparent.png"
        alt="El Solar Timbero — música, baile, comunidad"
        width={180}
        height={180}
        sizes="(max-width: 640px) 106px, 176px"
        preload
      />
    </Link>
  );
};
