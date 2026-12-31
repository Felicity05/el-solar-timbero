import { useRef, useState } from "react";
import type { PaymentStage } from "@/components/tickets/PaymentProcessingOverlay";
import { PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";

import styles from "./Checkout.module.css";
import { BsCreditCard } from "react-icons/bs";

type PaymentProps = {
  name: string;
  price: string;
  onEdit: () => void;
  slug: string;
  returnUrl: string;
  onPaid: (received: boolean) => void;
  onProcessing: (stage: PaymentStage | null) => void;
  checkSales: () => Promise<"open" | "closed" | "unavailable" | "expired" | "sold_out">;
  onClosed: () => void;
  onExpired: () => void;
  onSoldOut: () => void;
};

export function TicketPayment({ name, price, onEdit, slug, returnUrl, onPaid, onProcessing, checkSales, onClosed, onExpired, onSoldOut }: PaymentProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const inFlight = useRef(false);
  return (
    <form
      className={styles.payment}
      aria-busy={busy}
      onSubmit={async (event) => {
        event.preventDefault();
        if (!stripe || !elements || inFlight.current) return;
        inFlight.current = true;
        setBusy(true);
        setError("");
        onProcessing("confirming");
        const confirmed = false;
        try {
          const submitted = await elements.submit();
          if (submitted.error) {
            setError(submitted.error.message ?? "Check your payment details.");
            return;
          }
          const sales = await checkSales();
          if (sales === "expired") {
            onExpired();
            return;
          }
          if (sales === "sold_out") {
            onSoldOut();
            return;
          }
          if (sales === "closed") {
            onClosed();
            return;
          }
          if (sales !== "open") {
            setError("We couldn’t verify ticket availability. Please try again.");
            return;
          }
          const result = await stripe.confirmPayment({
            elements,
            confirmParams: {
              payment_method_data: { billing_details: { name } },
              return_url: `${returnUrl}?event=${encodeURIComponent(slug)}`,
            },
            redirect: "if_required",
          });
          if (result.error) setError(result.error.message ?? "Payment failed. Please try again.");
          else if (["succeeded", "processing"].includes(result.paymentIntent.status)) onPaid(result.paymentIntent.status === "succeeded");
          else setError("Your payment needs another step. Please try again.");
        } catch {
          setError("We couldn’t confirm payment. Check your connection and try again; your order will be reused.");
        } finally {
          inFlight.current = false;
          setBusy(false);
          if (!confirmed) {
            onProcessing(null);
          }
        }
      }}
    >
      <div className={styles.payHeader}>
        <BsCreditCard aria-hidden="true" />
        Pay by card{" "}
        <button className={styles.textAction} type="button" disabled={busy} onClick={onEdit}>
          <span aria-hidden="true">←</span> Edit details
        </button>
      </div>
      <PaymentElement
        options={{
          fields: { billingDetails: { name: "never" } },
          wallets: { applePay: "never", googlePay: "never", link: "never" },
          layout: { type: "accordion", defaultCollapsed: false },
        }}
        onReady={() => setLoaded(true)}
        onLoadError={() => setError("Payment fields couldn’t load. Please refresh and try again.")}
      />
      {error && <p role="alert">{error}</p>}
      <button className={styles.primaryAction} type="submit" disabled={!stripe || !loaded || busy}>
        {busy ? (
          "Confirming your payment…"
        ) : (
          <>
            Buy Now<span aria-hidden="true">{price}</span>
          </>
        )}
      </button>
    </form>
  );
}
