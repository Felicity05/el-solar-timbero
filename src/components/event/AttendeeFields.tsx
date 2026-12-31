import type { ChangeEvent } from "react";
import { referralSources } from "@/lib/rsvp/rsvp";
import styles from "../tickets/Checkout.module.css";

const fields = [
  { name: "name", type: "text", autoComplete: "name", maxLength: 100, rsvp: ["Name", "Your full name"], ticketed: ["Full name", "Mary Cruz"] },
  { name: "phone", type: "tel", autoComplete: "tel", maxLength: 40, rsvp: ["Phone number", "(201) 555-0123"], ticketed: ["Phone number", "3053879927"] },
  { name: "email", type: "email", autoComplete: "email", maxLength: 254, rsvp: ["Email", "you@email.com"], ticketed: ["Email address", "mary@example.com"] },
] as const;

type Field = (typeof fields)[number]["name"] | "referralSource";
type AttendeeFieldsProps = {
  errors?: Partial<Record<Field, string>>;
} & ({ mode: "ticketed" } | { mode: "rsvp"; values: Record<Field, string>; onChange: (field: Field, value: string) => void });

export default function AttendeeFields(props: AttendeeFieldsProps) {
  const ticketed = props.mode === "ticketed";
  const referralId = ticketed ? "ticket-referral" : "referralSource";

  // RSVP retains controlled values across server action responses. Checkout reads FormData directly.
  function binding(name: Field) {
    if (props.mode === "ticketed") return {};
    return {
      value: props.values[name],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => props.onChange(name, event.target.value),
    };
  }

  function errorProps(name: Field, id: string) {
    const invalid = !!props.errors?.[name];
    return {
      "aria-invalid": invalid,
      "aria-describedby": [name === "phone" && "phone-hint", invalid && `${id}-error`].filter(Boolean).join(" ") || undefined,
    };
  }

  function fieldError(name: Field, id: string) {
    const message = props.errors?.[name];
    return message ? (
      <p id={`${id}-error`} className="text-primary mt-1.5 text-[14px] font-semibold">
        {message}
      </p>
    ) : null;
  }

  return (
    <>
      {fields.map((field) => {
        const { name, type, autoComplete, maxLength } = field;
        const [label, placeholder] = field[props.mode];
        const id = ticketed ? `ticket-${name}` : name;
        return (
          <div key={name} className={styles.field}>
            <label htmlFor={id}>{label}</label>
            <input
              className={styles.control}
              id={id}
              name={name}
              type={type}
              autoComplete={autoComplete}
              required
              maxLength={maxLength}
              placeholder={placeholder}
              autoCapitalize={name === "email" ? "none" : undefined}
              spellCheck={name === "email" ? false : undefined}
              {...binding(name)}
              {...errorProps(name, id)}
            />
            {name === "phone" && (
              <p id="phone-hint" className={ticketed ? "text-dark-grey text-sm" : "text-navy mt-1.75 text-[13px] leading-[1.45]"}>
                Outside the US? Include + and your country code.
              </p>
            )}
            {fieldError(name, id)}
          </div>
        );
      })}
      <div className={styles.field}>
        <label htmlFor={referralId}>How did you hear about us?</label>
        <select
          className={styles.control}
          id={referralId}
          name="referralSource"
          required
          defaultValue={ticketed ? "" : undefined}
          {...binding("referralSource")}
          {...errorProps("referralSource", referralId)}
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
        {fieldError("referralSource", referralId)}
      </div>
    </>
  );
}
