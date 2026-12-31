import { useCallback, useEffect, useRef, useState } from "react";
import { Elements } from "@stripe/react-stripe-js";
import { type Appearance, loadStripe } from "@stripe/stripe-js";
import { validateTicketAttendee, ticketGiftCardDisclaimer } from "@/lib/tickets/promotion";
import { referralSources } from "@/lib/rsvp/rsvp";
import { formatEventPrice } from "@/lib/events/format-event";
import type { TicketSession } from "@/lib/tickets/types";
import styles from "./Checkout.module.css";
import { BsLock, BsCheckLg } from "react-icons/bs";
import { purchaseCredential, existingCredential } from "./credential";
import ReservationCountdown from "./ReservationCountdown";
import PaymentProcessingOverlay, { type PaymentStage } from "./PaymentProcessingOverlay";
import { useTicketPurchase } from "./useTicketPurchase";
import { useRouter } from "next/navigation";
import { TicketPayment } from "@/components/tickets/TicketPayment";

const key = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = key ? loadStripe(key) : null;
const appearance: Appearance = {
  theme: "stripe",
  variables: {
    colorPrimary: "#790503",
    colorBackground: "#f8d085",
    colorText: "#0c303b",
    colorTextPlaceholder: "#45545a",
    colorDanger: "#962719",
    fontFamily: "Arial, sans-serif",
    fontSizeBase: "16px",
    spacingUnit: "4px",
    borderRadius: "7px",
  },
  rules: {
    ".Block, .AccordionItem": { border: "none", boxShadow: "none", backgroundColor: "transparent" },
    ".Input": { border: "2px solid #0c303b", padding: "11px", boxShadow: "none" },
    ".Input:focus": { borderColor: "#790503", boxShadow: "0 0 0 2px #790503" },
    ".Input--invalid": { borderColor: "#962719" },
    ".Label": { fontWeight: "bold", color: "#0c303b" },
  },
};

export type TicketCheckoutActions = {
  initializeAction: (credential: string, data: FormData) => Promise<TicketSession>;
  cancelAction: (credential: string) => Promise<"canceled" | "paid" | "processing" | "error">;
  checkSalesAction: (credential?: string) => Promise<"open" | "closed" | "unavailable" | "expired" | "sold_out">;
};

type TicketPurchaseFormProps = TicketCheckoutActions & {
  slug: string;
  disclaimerVersion: string | null;
  currency: string;
  returnUrl: string;
  session: TicketSession | null;
  onSessionChange: (session: TicketSession | null) => void;
};

const buttonClass = "rounded-md border border-navy px-4 py-3 font-semibold disabled:opacity-50 cursor-pointer hover:bg-navy hover:text-white";

export default function TicketPurchaseForm({ slug, disclaimerVersion, currency, returnUrl, session, onSessionChange, initializeAction, checkSalesAction, cancelAction }: TicketPurchaseFormProps) {
  const form = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [progress, setProgress] = useState<PaymentStage | null>(null);
  const [editing, setEditing] = useState(false);
  const [attendeeName, setAttendeeName] = useState("");
  const payment = session?.status === "ready" && !editing;
  const paymentPanel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (payment) paymentPanel.current?.focus();
    else if (editing) form.current?.querySelector<HTMLInputElement>("#ticket-name")?.focus();
  }, [payment, editing]);
  const initializing = useRef(false);
  const attemptedData = useRef<FormData | null>(null);
  const [expired, setExpired] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const expire = useCallback(() => setExpired(true), []);
  const [starting, setStarting] = useState(false);
  const [version, setVersion] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [paymentResult, setPaymentResult] = useState<boolean | null>(null);
  const waiting = paymentResult !== null || session?.status === "processing";
  const { purchase, finished, retry } = useTicketPurchase(slug, waiting);
  const ready = purchase?.status === "paid" && purchase.ticket_status === "valid" && !!purchase.ticket_code && !!purchase.ticket_url;

  useEffect(() => {
    if (!ready || !purchase?.ticket_url) {
      return;
    }
    // The ready status reflects the actual fulfilled ticket; navigation follows the paint
    // never a fake percentage or arbitrary progress timer.
    let nextFrame = 0;
    const frame = requestAnimationFrame(() => {
      nextFrame = requestAnimationFrame(() => router.replace(new URL(purchase.ticket_url!).pathname));
    });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(nextFrame);
    };
  }, [ready, purchase?.ticket_url, router]);

  useEffect(() => {
    if (!version || session || expired || initializing.current || !stripePromise) return;

    const timer = setTimeout(async () => {
      if (!form.current || initializing.current) return;
      const data = attemptedData.current ?? new FormData(form.current);
      const valid = validateTicketAttendee(data, disclaimerVersion);
      if (!valid.success) return;
      setAttendeeName(valid.data.name);
      setEditing(false);
      attemptedData.current = data;
      initializing.current = true;
      setStarting(true);
      setFieldErrors({});
      try {
        const result = await initializeAction(await purchaseCredential(slug, valid.data.phone), data);
        onSessionChange(result);
      } catch {
        onSessionChange({
          status: "error",
          message: "Payment couldn’t load. Please try again.",
        });
      } finally {
        initializing.current = false;
        setStarting(false);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [version, session, expired, slug, initializeAction, disclaimerVersion, onSessionChange]);

  const locked = starting || cancelling || waiting || progress !== null;
  async function cancelPurchase() {
    if (cancelling) return;
    setCancelling(true);
    setCancelError("");
    try {
      const credential = existingCredential(slug);
      const result = credential ? await cancelAction(credential) : "error";
      if (result === "paid" || result === "processing") {
        setExpired(false);
        onSessionChange({ status: "processing", paymentReceived: result === "paid" });
        return;
      }
      if (result !== "canceled") {
        setCancelError("We couldn’t confirm cancellation. Please try again. Don’t start another payment yet.");
        return;
      }
      form.current?.reset();
      attemptedData.current = null;
      setFieldErrors({});
      setVersion(0);
      onSessionChange(null);
      setExpired(false);
    } catch {
      setCancelError("We couldn’t confirm cancellation. Please try again. Don’t start another payment yet.");
    } finally {
      setCancelling(false);
    }
  }

  let stage = progress ?? "confirming";
  if (ready) {
    stage = "ready";
  } else if (waiting && purchase && (paymentResult === true || (session?.status === "processing" && session.paymentReceived) || purchase.status === "paid")) {
    stage = "preparing";
  } else if (waiting && (paymentResult === true || (session?.status === "processing" && session.paymentReceived))) {
    stage = "received";
  }

  const showProcessingOverlay = progress !== null || waiting || ready;

  return (
    <>
      {showProcessingOverlay && <PaymentProcessingOverlay stage={stage} stalled={finished} onRetryAction={retry} />}
      {expired && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            void cancelPurchase();
          }}
          aria-labelledby="reservation-expired-title"
          className="bg-paper text-navy border-primary fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg border-2 p-7 text-center shadow-xl"
        >
          <h2 id="reservation-expired-title" className="font-heading text-3xl uppercase">
            Timer expired
          </h2>
          <button
            type="button"
            aria-label="Close popup"
            className="hover:text-primary absolute top-3 right-4 cursor-pointer text-2xl leading-none"
            disabled={cancelling}
            onClick={() => void cancelPurchase()}
          >
            <span aria-hidden="true">×</span>
          </button>
          <p className="my-5 text-lg">Your timer expired. Would you like to try to reserve your ticket again?</p>
          <div className="flex justify-center gap-4">
            <button
              type="button"
              className={buttonClass}
              disabled={cancelling}
              onClick={() => {
                onSessionChange(null);
                setExpired(false);
                setVersion((v) => v + 1);
              }}
            >
              Try again
            </button>
            <button type="button" className={buttonClass} disabled={cancelling} onClick={() => void cancelPurchase()}>
              {cancelling ? "Cancelling…" : "Cancel"}
            </button>
          </div>
          {cancelError && (
            <p role="alert" className="text-primary mt-4">
              {cancelError}
            </p>
          )}
        </dialog>
      )}
      <div className={styles.details}>
        <ol className={styles.steps} aria-label="Checkout steps">
          <li aria-current={!payment ? "step" : undefined}>
            <span>{payment ? <BsCheckLg aria-label="Complete" /> : 1}</span>Your details
          </li>
          <li aria-current={payment ? "step" : undefined}>
            <span className={"pb-0.5 pl-0.5"}>2</span>Payment
          </li>
        </ol>
        <form
          hidden={payment}
          className={styles.fields}
          ref={form}
          onSubmit={(e) => e.preventDefault()}
          onChange={() => {
            attemptedData.current = null;
            onSessionChange(null);
            setVersion((v) => v + 1);
          }}
          noValidate
          onBlur={(e) => {
            if (!form.current || locked) return;
            const validation = validateTicketAttendee(new FormData(form.current), disclaimerVersion);
            const errors: Record<string, string> = {};
            if (!validation.success) {
              for (const issue of validation.error.issues) {
                const field = String(issue.path[0]);
                if (field === e.target.name || fieldErrors[field] || field === "giftCardDisclaimerAccepted") errors[field] = issue.message;
              }
            }
            setFieldErrors(errors);
          }}
        >
          <div className="absolute size-px overflow-hidden [clip-path:inset(50%)]" aria-hidden="true">
            <label htmlFor="ticket-website">Leave empty</label>
            <input id="ticket-website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          <p className="text-dark-grey">
            One ticket per person per event. All fields required.<span className="text-primary">*</span>
          </p>
          <fieldset disabled={locked}>
            <legend className="sr-only">Your ticket details</legend>
            {(
              [
                ["name", "Full name", "Mary Cruz", "text", "name", 100],
                ["phone", "Phone number", 3053879927, "tel", "tel", 40],
                ["email", "Email address", "mary@example.com", "email", "email", 254],
              ] as const
            ).map(([name, label, placeholder, type, autoComplete, maxLength]) => (
              <div key={name} className={styles.field}>
                <label htmlFor={`ticket-${name}`}>{label}</label>
                <input
                  className={styles.control}
                  id={`ticket-${name}`}
                  name={name}
                  type={type}
                  autoComplete={autoComplete}
                  placeholder={placeholder.toString()}
                  required
                  maxLength={maxLength}
                  autoCapitalize={name === "email" ? "none" : undefined}
                  spellCheck={name === "email" ? false : undefined}
                  aria-invalid={!!fieldErrors[name]}
                  aria-describedby={[name === "phone" && "phone-hint", fieldErrors[name] && `ticket-${name}-error`].filter(Boolean).join(" ") || undefined}
                />
                {/*this is not showing up-- why???*/}
                {name === "phone" && (
                  <p className={"text-dark-grey text-sm"} id="phone-hint">
                    Outside the US? Include + and your country code.
                  </p>
                )}
                {fieldErrors[name] && (
                  <p className="text-primary mt-1.5 text-[14px] font-semibold" id={`ticket-${name}-error`}>
                    {fieldErrors[name]}
                  </p>
                )}
              </div>
            ))}
            <div className={styles.field}>
              <label htmlFor="ticket-referral">How did you hear about us?</label>
              <select className={styles.control} id="ticket-referral" name="referralSource" defaultValue="" required aria-invalid={!!fieldErrors.referralSource}>
                <option value="" disabled>
                  Select an option
                </option>
                {referralSources.map((source) => (
                  <option key={source}>{source}</option>
                ))}
              </select>
              {fieldErrors.referralSource && <p className="text-primary mt-1.5 text-[14px] font-semibold">{fieldErrors.referralSource}</p>}
            </div>
            {disclaimerVersion !== null && (
              <div className={styles.consent}>
                <input type="hidden" name="displayed_disclaimer_version" value={disclaimerVersion} />
                <label className="flex cursor-pointer items-start gap-3" htmlFor="ticket-gift-card">
                  <input
                    className="accent-dark-primary size-5 shrink-0 cursor-pointer"
                    id="ticket-gift-card"
                    name="giftCardDisclaimerAccepted"
                    type="checkbox"
                    required
                    aria-invalid={!!fieldErrors.giftCardDisclaimerAccepted}
                    aria-describedby="ticket-gift-card-note ticket-gift-card-error"
                  />
                  <span>{ticketGiftCardDisclaimer}</span>
                </label>
                <p id="ticket-gift-card-error" className="text-primary mt-1.5 text-[14px] font-semibold">
                  {fieldErrors.giftCardDisclaimerAccepted}
                </p>
              </div>
            )}
          </fieldset>
        </form>

        {editing && session?.status === "ready" && (
          <button className={styles.buy} type="button" onClick={() => setEditing(false)}>
            Return to payment
          </button>
        )}
        {!stripePromise && <p role="alert">Ticket payments are temporarily unavailable. Please try again later.</p>}
        {starting && <p role="status">Preparing secure payment…</p>}
        {!session && !starting && stripePromise && <p className="sr-only">Secure payment fields appear once your attendee details are complete.</p>}

        {session?.status === "checking" && (
          <div role="status" className="border-border border-l-4 p-4">
            <p>We’re checking an existing payment. Please don’t pay again until its status is confirmed.</p>
            <button
              type="button"
              className="mt-3 block underline"
              onClick={() => {
                onSessionChange(null);
                setVersion((v) => v + 1);
              }}
            >
              Check payment status
            </button>
          </div>
        )}

        {session?.status === "error" && (
          <div role="alert" className="border-primary text-primary border-l-4 p-4">
            {session.message}
            <button
              type="button"
              className="mt-3 block underline"
              onClick={() => {
                onSessionChange(null);
                setVersion((v) => v + 1);
              }}
            >
              Retry loading payment
            </button>
          </div>
        )}

        {session?.status === "ready" && session.reservationExpiresAt && <ReservationCountdown expiresAt={session.reservationExpiresAt} active={!locked && !expired} onExpiredAction={expire} />}
        {session?.status === "ready" && !expired && stripePromise && (
          <div className="outline-none" ref={paymentPanel} hidden={editing} tabIndex={-1} aria-label="Payment" role="group">
            <Elements key={session.clientSecret} stripe={stripePromise} options={{ clientSecret: session.clientSecret, appearance }}>
              <TicketPayment
                name={attendeeName}
                price={formatEventPrice(session.amountCents, currency)}
                onEdit={() => setEditing(true)}
                slug={slug}
                returnUrl={returnUrl}
                onPaid={(received) => {
                  setPaymentResult(received);
                  setProgress(received ? "received" : "confirming");
                }}
                onProcessing={setProgress}
                checkSales={() => checkSalesAction(existingCredential(slug) ?? undefined)}
                onExpired={expire}
                onSoldOut={() => onSessionChange({ status: "sold_out" })}
                onClosed={() => onSessionChange({ status: "closed" })}
              />
            </Elements>
          </div>
        )}

        <p className={styles.secure}>
          <BsLock aria-hidden="true" /> All sales are final. Secure payments handled via Stripe.
        </p>
      </div>
    </>
  );
}
