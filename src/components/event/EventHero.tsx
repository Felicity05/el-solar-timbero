import type { ReactNode } from "react";
import Image from "next/image";
import HeroTitle from "./HeroTitle";
import HeroEventDetails from "./HeroEventDetails";
import type { RsvpEvent } from "@/lib/rsvp/rsvp-event";
import styles from "./EventHero.module.css";

export default function EventHero({ event, cta }: { event: RsvpEvent; cta?: ReactNode }) {
  return (
    <>
      <div aria-hidden="true" className="pb-1.5">
        <div className="bg-dark-primary h-1" />
      </div>
      <section className={styles.hero} data-gift-card={event.disclaimer_version !== null} aria-labelledby="event-title">
        <div className={styles.scene} aria-hidden="true">
          <Image src="/artwork/timbero/flag-vintage-copy.png" alt="" width={490} height={262} sizes="(max-width: 540px) 38vw, min(28vw, 572px)" loading="eager" className={styles.flag} />
          <Image src="/artwork/timbero/havana-rising.png" alt="" width={583} height={284} sizes="32vw" loading="eager" className={styles.havana} />
          <Image src="/artwork/timbero/drummer.webp" alt="" width={475} height={636} sizes="(max-width: 540px) 34vw, min(30vw, 510px)" loading="eager" className={styles.drummer} />
          <Image src="/artwork/timbero/dancer.webp" alt="" width={604} height={746} sizes="(max-width: 640px) 38vw, min(31vw, 620px)" loading="eager" className={styles.dancer} />
        </div>

        <div className={styles.content}>
          <div className={styles.poster}>
            <div className={styles.posterHeading}>
              <Image src="/artwork/timbero/el_solar_timbero_logo.png" alt="El Solar Timbero" width={1833} height={639} sizes="(max-width: 640px) 50vw, 380px" className={styles.logo} />
              <p className={`${styles.presents} text-navy font-serif uppercase`}>Presents</p>
              <HeroTitle name={event.name} />
              <p className={`${styles.tagline} font-cursive text-navy`} lang="es">
                Timba, Son y lo mejor de la música cubana
              </p>
              <Image src="/artwork/timbero/star_divider.png" alt="" width={1985} height={152} sizes="(max-width: 640px) 90vw, 720px" className={styles.divider} />
              <HeroEventDetails event={event} />
            </div>
            {cta}
          </div>
        </div>
      </section>
      <div aria-hidden="true" className="pt-1.5">
        <div className="bg-dark-primary h-1" />
      </div>
    </>
  );
}
