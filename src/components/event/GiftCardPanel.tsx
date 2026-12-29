import Image from "next/image";
import { FaGift, FaTicket } from "react-icons/fa6";

export default function GiftCardPanel({ ticketed }: { ticketed: boolean }) {
  return (
    <aside
      id="gift-card-instructions"
      tabIndex={-1}
      aria-labelledby="gift-card-title"
      className="text-navy border-dark-primary mobile:mb-9 mobile:border-b-2 mobile:border-r-0 mobile:pb-6 mobile:pr-0 tablet:pr-4 font-body scroll-mt-6 border-r-2 border-dashed pr-6"
    >
      <h2 id="gift-card-title" className="tablet:gap-1 tablet:text-2xl mobile:gap-2 mobile:text-2xl flex items-center justify-center gap-3 text-center font-serif text-3xl leading-tight">
        <Image src="/artwork/timbero/left-emphasis.png" alt="" width={49} height={57} className="tablet:h-15 mobile:h-10 h-13 w-auto shrink-0" />
        {ticketed ? <span className="font-semibold drop-shadow-[1px_1px_0px_var(--color-dark-primary)]">Included with your ticket </span> : "Gift card instructions"}
        <Image src="/artwork/timbero/right-emphasis.png" alt="" width={49} height={57} className="tablet:h-15 mobile:h-10 h-13 w-auto shrink-0" />
      </h2>
      <Image
        src="/artwork/timbero/Midnight-Havana%20Son-Gift-Card.png"
        alt=""
        width={1586}
        height={992}
        sizes="(max-width: 640px) 80vw, (max-width: 1000px) 30vw, 320px"
        className="mx-auto mt-4 mb-8 h-auto w-[92%] max-w-80 -rotate-4 rounded-md shadow-lg drop-shadow-[4px_4px_1px_var(--color-dark-primary)]"
      />
      <div className="mx-auto grid max-w-sm grid-cols-[auto_1fr] gap-x-2 gap-y-5 text-lg leading-tight">
        <FaTicket aria-hidden="true" className="text-dark-primary mt-1 -rotate-45" />
        <div>
          <h3 className="font-heading text-xl uppercase">At the door</h3>
          <p>{ticketed ? "Show the ticket QR code from your confirmation email." : "Use your RSVP details for check-in."}</p>
        </div>
        <FaGift aria-hidden="true" className="text-dark-primary mt-1" />
        <div>
          <h3 className="font-heading text-xl uppercase">At the restaurant</h3>
          <p>
            {ticketed
              ? "Show your server the Guantanamera gift card QR code sent via SMS. Your ticket QR code is for admission only."
              : "If Guantanamera sends you a gift card QR code, show it to your server."}
          </p>
        </div>
      </div>
    </aside>
  );
}
