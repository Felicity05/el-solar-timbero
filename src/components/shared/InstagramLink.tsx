type InstagramLinkProps = {
  className?: string;
  footer?: boolean;
};

export default function InstagramLink({ className = "", footer = false }: InstagramLinkProps) {
  return (
    <a
      className={
        footer
          ? "mobile:gap-1 mobile:flex-row mobile:text-left mobile:text-[13px] inline-flex flex-col items-center gap-2 underline-offset-4 hover:underline [&>svg]:size-[clamp(36px,4.8vw,76px)]"
          : `group inline-flex min-h-12 items-center justify-center gap-3 text-left text-[14px] leading-[1.3] ${className}`
      }
      href="https://www.instagram.com/el_solar_timbero/"
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none" />
      </svg>
      <span>
        Follow us on Instagram
        {!footer && (
          <strong className="font-heading mobile:text-[23px] block text-[25px] uppercase group-hover:underline group-hover:underline-offset-4">
            @elsolartimbero <span aria-hidden="true"></span>
          </strong>
        )}
      </span>
    </a>
  );
}
