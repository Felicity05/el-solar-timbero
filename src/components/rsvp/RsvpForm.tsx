import { useState, type Ref } from "react";
import { giftCardDisclaimer, referralSources, type RsvpField, type RsvpState } from "@/lib/rsvp/rsvp";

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

  function errorProps(field: RsvpField) {
    return {
      "aria-invalid": !!state.errors?.[field],
      "aria-describedby": state.errors?.[field] ? `${field}-error` : undefined,
    };
  }

  function fieldError(field: RsvpField) {
    return state.errors?.[field] ? (
      <p className="text-primary mt-1.5 text-[14px] leading-[1.35] font-semibold" id={`${field}-error`}>
        {state.errors[field]}
      </p>
    ) : null;
  }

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
          <div className={styles.field}>
            <label htmlFor="name">Name</label>
            <input
              className={styles.control}
              id="name"
              name="name"
              autoComplete="name"
              placeholder="Your full name"
              required
              maxLength={100}
              value={values.name}
              onChange={(e) => setValues({ ...values, name: e.target.value })}
              {...errorProps("name")}
            />
            {fieldError("name")}
          </div>
          <div className={styles.field}>
            <label htmlFor="phone">Phone number</label>
            <input
              className={styles.control}
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="(201) 555-0123"
              required
              maxLength={40}
              value={values.phone}
              onChange={(e) => setValues({ ...values, phone: e.target.value })}
              {...errorProps("phone")}
              aria-describedby={`phone-hint${state.errors?.phone ? " phone-error" : ""}`}
            />
            <p id="phone-hint" className="text-navy mt-1.75 text-[13px] leading-[1.45]">
              Outside the US? Include + and your country code.
            </p>
            {fieldError("phone")}
          </div>
          <div className={styles.field}>
            <label htmlFor="email">Email</label>
            <input
              className={styles.control}
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@email.com"
              required
              maxLength={254}
              value={values.email}
              onChange={(e) => setValues({ ...values, email: e.target.value })}
              {...errorProps("email")}
            />
            {fieldError("email")}
          </div>
          <div className={styles.field}>
            <label htmlFor="referralSource">How did you hear about us?</label>
            <select
              className={styles.control}
              id="referralSource"
              name="referralSource"
              required
              value={values.referralSource}
              onChange={(e) => setValues({ ...values, referralSource: e.target.value })}
              {...errorProps("referralSource")}
            >
              <option value="" disabled>
                Select an option
              </option>
              {referralSources.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
            {fieldError("referralSource")}
          </div>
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
                  {...errorProps("giftCardDisclaimerAccepted")}
                  aria-describedby={state.errors?.giftCardDisclaimerAccepted ? "rsvp-gift-card-note giftCardDisclaimerAccepted-error" : "rsvp-gift-card-note"}
                />
                <span>{giftCardDisclaimer}</span>
              </label>
              {fieldError("giftCardDisclaimerAccepted")}
            </div>
          )}
        </fieldset>
        <button type="submit" className={styles.buy} disabled={pending}>
          {pending ? "Saving your RSVP…" : "RSVP"}
        </button>
        <p className="text-navy mt-4 text-center text-sm leading-normal">
          We collect these details to manage this event’s RSVPs
          {disclaimerVersion !== null ? " and the offer described above" : ""}. For questions about your information, contact{" "}
          <a className="underline underline-offset-[3px]" href="https://www.instagram.com/el_solar_timbero/" target="_blank" rel="noopener noreferrer">
            @elsolartimbero
          </a>
          .
        </p>
      </form>
    </div>
  );
}
