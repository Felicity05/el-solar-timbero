import type { ReactNode } from "react";

type RegistrationLayoutProps = {
  children: ReactNode;
  aside: ReactNode;
  hasGiftCard: boolean;
};

export default function RegistrationLayout({ children, aside, hasGiftCard }: RegistrationLayoutProps) {
  const columns = hasGiftCard ? "grid-cols-[minmax(0,40%)_minmax(0,1fr)] tablet:grid-cols-[minmax(0,36%)_minmax(0,1fr)]" : "grid-cols-[minmax(0,1fr)_310px] tablet:grid-cols-[minmax(0,1fr)_220px]";

  return (
    <div className={`${columns} tablet:gap-7.5 tablet:px-7.5 tablet:py-10.5 mobile:block mobile:px-5 mobile:pt-5 mobile:pb-7.5 narrow:px-4 relative grid gap-13.5 px-16 pt-8 pb-15`}>
      {hasGiftCard && aside}
      {children}
      {!hasGiftCard && aside}
    </div>
  );
}
