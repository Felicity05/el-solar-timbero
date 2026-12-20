const base = "cursor-pointer font-serif font-black tracking-wider transition-transform duration-150 hover:scale-[1.02] hover:brightness-110 active:scale-[0.98]";
const outlined = "text-light-paper border-light-paper bg-dark-primary ring-dark-primary border-2 ring-7 tablet:border-1";

export const outlinedButtonStyle = `${base} ${outlined}`;

// SiteHeader supplies its own desktop padding and font size.
export const buttonStyle = `${outlinedButtonStyle} min-[1001px]:leading-[1.4] tablet:text-sm tablet:px-1.5`;
