import { rsvpGiftCardEligibility } from "@/lib/rsvp/rsvp";
import { ticketGiftCardAmount } from "@/lib/tickets/promotion";
import Image from "next/image";
import { BsCreditCardFill } from "react-icons/bs";
import { FaGift } from "react-icons/fa6";

export default function GiftCardBanner({ ticketed }: { ticketed: boolean }) {
  return (
    <section
      aria-labelledby="gift-card-offer"
      className="text-navy font-body mobile:flex-wrap mobile:gap-x-3 mobile:px-3 mx-auto flex max-w-6xl items-center justify-center gap-x-5 px-4 pt-1.5 min-[1001px]:grid min-[1001px]:-translate-x-15 min-[1001px]:grid-cols-[minmax(10rem,1fr)_auto_auto_minmax(10rem,1fr)]"
    >
      <div aria-hidden="true" className="flex shrink-0 items-center gap-2 min-[1001px]:col-start-2">
        <Image src="/artwork/timbero/left-emphasis.png" alt="" width={45} height={57} className="mobile:h-12 h-15 w-auto" />
        <span className="text-dark-primary mobile:text-[3.75rem] relative flex h-[0.75em] w-[1em] items-center justify-center text-[4.5rem]">
          <BsCreditCardFill className="absolute size-[1em]" />
          <span className="text-light-yellow absolute top-[70%] left-[65%] -translate-1/2 font-serif text-[0.40em] leading-none tracking-tighter">{ticketed ? ticketGiftCardAmount : <FaGift />}</span>
        </span>
        <Image src="/artwork/timbero/right-emphasis.png" alt="" width={45} height={57} className="mobile:h-12 h-15 w-auto" />
      </div>
      <div className="mobile:flex-1 min-w-0 pb-2">
        <h2 id="gift-card-offer" className="mobile:text-xl font-serif text-[clamp(1.35rem,2.2vw,2rem)] leading-none">
          Guantanamera Gift Card {ticketed ? "Included" : "Offer"}
        </h2>
        <p className="mobile:text-base font-body text-lg leading-tight">
          {ticketed ? (
            <>
              Use it for <strong className="text-dark-primary font-bold">food &amp; drinks any day</strong>, even after the social. No expiration date!
            </>
          ) : (
            rsvpGiftCardEligibility
          )}
        </p>
      </div>
      <a
        className="text-dark-primary mobile:basis-full mobile:justify-center inline-flex min-h-11 shrink-0 items-center pb-6 font-serif text-xl min-[1001px]:translate-x-8 min-[1001px]:justify-self-end"
        href="#gift-card-instructions"
      >
        <span className="inline-flex items-center gap-2 border-b-2 border-current">
          How to use it <span aria-hidden="true">→</span>
        </span>
      </a>
    </section>
  );
}
