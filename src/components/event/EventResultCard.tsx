import type { ReactNode } from "react";
import EventDetails, { type EventDetailsData } from "./EventDetails";

type EventResultCardProps = {
  name: string;
  event: EventDetailsData;
  fullDate?: boolean;
  showAdmission?: boolean;
  children?: ReactNode;
};

export default function EventResultCard({ name, event, fullDate = false, showAdmission = true, children }: EventResultCardProps) {
  return (
    <div className="bg-paper mobile:px-2 mx-auto my-8 border-y-2 border-dashed border-accent-gold px-4 py-6 text-center">
      <h2 className="font-heading text-navy mobile:text-[31px] text-[40px] leading-[1.1] uppercase">{name}</h2>
      <p className="font-heading text-navy mobile:text-[16px] text-[20px] tracking-[.06em] uppercase" lang="es">
        Música <span className="text-primary">★</span> Baile <span className="text-primary">★</span> Comunidad
      </p>
      <EventDetails event={event} fullDate={fullDate} showAdmission={showAdmission} />
      {children}
    </div>
  );
}
