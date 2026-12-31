import { useState, type Ref } from "react";
import { giftCardDisclaimer, type RsvpState } from "@/lib/rsvp/rsvp";

import AttendeeFields from "../event/AttendeeFields";
import styles from "../tickets/Checkout.module.css";

type RsvpFormProps = {
  disclaimerVersion: string | null;
  state: RsvpState;
  formAction: (formData: FormData) => void;
  pending: boolean;
  errorSummaryRef: Ref<HTMLDivElement>;
};

// Imported by RsvpExperience, so this component is inside its client boundary.
export default function RsvpForm({ state, formAction, pending, errorSummaryRef, disclaimerVersion }: RsvpFormProps) {
  const [values, setValues] = useState({
    name: "",
    phone: "",
    email: "",
    referralSource: "",
    giftCardDisclaimerAccepted: false,
  });

  const consentError = state.errors?.giftCardDisclaimerAccepted;

  return (
    <div className={styles.details}>
      <p className="text-dark-grey mt-6">
        Save your spot on the dance floor. All fields are required<span className="text-primary">*</span>
      </p>
      {/* React resets action forms after responses, including validation errors.
      Preserve all entered values until the server confirms the RSVP. */}
      <form className={styles.fields} action={formAction} noValidate aria-busy={pending} onReset={(event) => event.preventDefault()}>
        {state.status === "error" && (
          <div className="border-primary bg-surface text-primary mb-5 border-l-4 px-4 py-3" role="alert" tabIndex={-1} ref={errorSummaryRef}>
            {state.message}
          </div>
        )}
        <div className="absolute size-px overflow-hidden [clip-path:inset(50%)]" aria-hidden="true">
          <label htmlFor="website">Leave this field empty</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <fieldset disabled={pending}>
          <legend className="sr-only">Your RSVP details</legend>
          <AttendeeFields mode="rsvp" values={values} errors={state.errors} onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))} />
          {disclaimerVersion !== null && (
            <div className={styles.consent}>
              <input type="hidden" name="displayed_disclaimer_version" value={disclaimerVersion} />
              <label className="flex cursor-pointer items-start gap-3" htmlFor="giftCardDisclaimerAccepted">
                <input
                  className="accent-dark-primary size-5 shrink-0 cursor-pointer"
                  id="giftCardDisclaimerAccepted"
                  name="giftCardDisclaimerAccepted"
                  type="checkbox"
                  required
                  checked={values.giftCardDisclaimerAccepted}
                  onChange={(e) => setValues({ ...values, giftCardDisclaimerAccepted: e.target.checked })}
                  aria-invalid={!!consentError}
                  aria-describedby={consentError ? "rsvp-gift-card-note giftCardDisclaimerAccepted-error" : "rsvp-gift-card-note"}
                />
                <span>{giftCardDisclaimer}</span>
              </label>
              {consentError && (
                <p className="text-primary mt-1.5 text-[14px] font-semibold" id="giftCardDisclaimerAccepted-error">
                  {consentError}
                </p>
              )}
            </div>
          )}
        </fieldset>
        <button type="submit" className={styles.primaryAction} disabled={pending}>
          {pending ? "Saving your RSVP…" : "RSVP"}
        </button>
        <p className="text-navy mt-4 text-center text-sm leading-normal">
          We collect these details to manage this event’s RSVPs
          {disclaimerVersion !== null ? " and the offer described above" : ""}. For questions about your information, contact{" "}
          <a className={styles.textAction} href="https://www.instagram.com/el_solar_timbero/" target="_blank" rel="noopener noreferrer">
            @elsolartimbero
          </a>
          .
        </p>
      </form>
    </div>
  );
}
