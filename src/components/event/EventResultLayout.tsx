import type { ReactNode } from "react";

export default function EventResultLayout({
  title,
  subtitle,
  description,
  children,
  afterCard,
  lang = "en",
  subtitleLang,
  titleId = "result-title",
}: {
  title: ReactNode;
  subtitle: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  afterCard?: ReactNode;
  lang?: string;
  subtitleLang?: string;
  titleId?: string;
}) {
  return (
    <section className="text-navy border-dark-primary relative isolate overflow-hidden border-t-4 border-double px-5 pt-12 pb-[clamp(130px,19vw,300px)] text-center" aria-labelledby={titleId}>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-10 h-[clamp(180px,29vw,460px)] bg-[url('/artwork/parchment-havana-background-malecon-day.png')] mask-[linear-gradient(transparent,black_70%)] bg-cover bg-bottom"
      />
      <div className="relative mx-auto max-w-162.5">
        <p className="text-primary mb-4 text-2xl" aria-hidden="true">
          ― ★ ―
        </p>
        <h1 id={titleId} tabIndex={-1} lang={lang} className="font-serif text-[clamp(34px,6vw,68px)] leading-none focus:outline-none">
          {title}
        </h1>
        <p lang={subtitleLang} className="mobile:text-xl mt-5 font-serif text-2xl">
          {subtitle}
        </p>
        {description && <div className="mt-3">{description}</div>}
        {children}
        {afterCard}
      </div>
    </section>
  );
}
