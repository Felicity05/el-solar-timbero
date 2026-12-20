import type { ReactNode } from "react";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";

type SiteLayoutProps = {
  children: ReactNode;
  page: "home" | "ticket";
  ticketed?: boolean;
  centerContent?: boolean;
};

export default function SiteLayout({ children, page, ticketed, centerContent = false }: SiteLayoutProps) {
  const isHome = page === "home";

  return (
    <div data-payment-page={isHome || undefined} className={`paper-surface mx-auto w-full overflow-clip shadow-[0_0_60px_#35271935] ${centerContent ? "flex min-h-dvh flex-col" : ""}`}>
      <a href="#main" className="bg-surface absolute -top-25 left-4 z-30 px-5 py-3 focus:top-4">
        Skip to content
      </a>
      <SiteHeader showEventCta={isHome} ticketed={ticketed} />
      <main id="main" className={centerContent ? "flex flex-1 items-center justify-center" : undefined}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
