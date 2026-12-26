"use client";

import { ArrowRight, CircleCheck, Clock3, CreditCard } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { bdt } from "@/features/marketplace/equipment";
import { submitPaymentAction } from "@/features/transactions/actions";
import {
  bookingHref,
  isClosed,
  stripeCheckoutUrl,
  type Checkout,
} from "@/features/transactions/booking";
import { RentalStatus, RentalSummary } from "./rental-summary";

type PaymentAction = "open" | "check" | "cancel";

export function CheckoutScreen({
  initial,
  statusPage,
  returned,
}: {
  initial: Checkout;
  statusPage: boolean;
  returned?: "success" | "cancelled";
}) {
  const router = useRouter();
  const [checkout, setCheckout] = useState(initial);
  const [time, setTime] = useState<number>();
  const [busy, setBusy] = useState<PaymentAction>();
  const [error, setError] = useState("");
  const [attempted, setAttempted] = useState(Boolean(statusPage));
  const [cancelling, setCancelling] = useState(returned === "cancelled");
  const lock = useRef(false);
  const checkedOnArrival = useRef(false);
  const deadline = Date.parse(checkout.expiresAt);
  const remaining =
    time === undefined
      ? undefined
      : Math.max(0, Math.ceil((deadline - time) / 1000));
  const closed = isClosed(checkout);
  const confirmed =
    checkout.status === "converted" && checkout.paymentStatus === "paid"
      ? checkout.booking
      : null;
  const countdown = !confirmed && !closed && remaining !== 0;
  const pending =
    !confirmed &&
    !closed &&
    (attempted ||
      cancelling ||
      remaining === 0 ||
      checkout.status !== "active");
  const equipmentPath = `/equipment/${checkout.equipment.id}`;
  const path = `/checkout/${checkout.id}`;

  useEffect(() => {
    if (!countdown) return;
    const firstTick = window.setTimeout(() => setTime(Date.now()), 0);
    const timer = window.setInterval(() => setTime(Date.now()), 1000);
    function restore(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener("pageshow", restore);
    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(timer);
      window.removeEventListener("pageshow", restore);
    };
  }, [countdown]);

  const run = useCallback(
    async (action: PaymentAction) => {
      if (lock.current) return;
      if (action === "open" && Date.now() >= deadline) {
        setTime(Date.now());
        return;
      }
      lock.current = true;
      setBusy(action);
      setError("");
      if (action === "cancel") setCancelling(true);
      let leaving = false;
      try {
        const response = await submitPaymentAction(initial.id, action);
        setAttempted(true);
        if (!response.ok) {
          setError(
            response.error.code === "CHECKOUT_TOTAL_UNSUPPORTED" ||
              response.error.status === 401 ||
              response.error.status === 403
              ? response.error.message
              : "Payment status is temporarily unavailable. Try again from this checkout.",
          );
          return;
        }
        const result = response.value.data;
        setCheckout(result);
        if (action === "open" && result.checkoutUrl) {
          const destination = stripeCheckoutUrl(result.checkoutUrl);
          if (destination) {
            leaving = true;
            window.location.assign(destination);
            return;
          }
          setError(
            "The checkout link was invalid. Check payment status before you retry.",
          );
        }
        if (!statusPage && (isClosed(result) || result.status === "converted"))
          router.replace(`${path}/status`);
      } catch {
        setAttempted(true);
        setError(
          "Payment status is temporarily unavailable. Try again from this checkout.",
        );
      } finally {
        if (!leaving) {
          lock.current = false;
          setBusy(undefined);
        }
      }
    },
    [deadline, initial.id, path, router, statusPage],
  );

  useEffect(() => {
    if (
      !statusPage ||
      checkedOnArrival.current ||
      isClosed(initial) ||
      initial.status === "converted"
    )
      return;
    if (!returned && initial.status !== "processing") return;
    const begin = window.setTimeout(() => {
      checkedOnArrival.current = true;
      void run(returned === "cancelled" ? "cancel" : "check");
    }, 0);
    return () => window.clearTimeout(begin);
  }, [initial, returned, run, statusPage]);

  const step = confirmed || closed || statusPage ? 2 : 1;
  const canOpen = !statusPage && !cancelling && remaining !== 0;
  const canReturnToHandoff =
    statusPage &&
    !cancelling &&
    checkout.status === "active" &&
    remaining !== 0;

  return (
    <div className="wrap checkout-page">
      <ol className="checkout-steps" aria-label="Checkout progress">
        {["Rental details", "Payment", "Confirmation"].map((label, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined}>
            <span aria-hidden="true">{index + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <div className="checkout-grid">
        <section className="checkout-state" aria-busy={Boolean(busy)}>
          {confirmed ? (
            <>
              <div className="checkout-intro" role="status">
                <CircleCheck className="checkout-icon" aria-hidden="true" />
                <h1>
                  {confirmed.status === "cancelled"
                    ? "Rental cancelled"
                    : confirmed.status === "completed"
                      ? "Rental completed"
                      : "Rental confirmed"}
                </h1>
                <p>Payment received.</p>
                {confirmed.status === "cancelled" && (
                  <p>
                    The booking was cancelled. GearPort does not issue an
                    automatic refund.
                  </p>
                )}
                <div className="checkout-statuses">
                  <RentalStatus status={checkout.paymentStatus} />
                  <RentalStatus status={confirmed.status} />
                </div>
              </div>
              <div className="workspace-actions">
                <Link
                  className="button button-primary"
                  href={bookingHref("customer", undefined, confirmed.id)}
                >
                  View rental details
                </Link>
                <Link className="button button-secondary" href="/equipment">
                  Browse equipment
                </Link>
              </div>
            </>
          ) : closed ? (
            <>
              <div className="checkout-intro" role="status">
                <Clock3 className="checkout-icon" aria-hidden="true" />
                <h1>
                  {checkout.status === "expired"
                    ? "Reservation expired"
                    : "Checkout cancelled"}
                </h1>
                <p>
                  {checkout.paymentStatus === "unpaid" &&
                    "No payment was taken. "}
                  Your draft is saved. We’ll check price and availability when
                  you review it.
                </p>
                <RentalStatus status={checkout.paymentStatus} />
              </div>
              <div className="workspace-actions">
                <Link
                  className="button button-primary"
                  href={`${equipmentPath}?review=${checkout.id}`}
                >
                  Review booking
                </Link>
                <Link className="button button-secondary" href={equipmentPath}>
                  View equipment
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="checkout-intro" role="status">
                {pending ? (
                  <Clock3 className="checkout-icon" aria-hidden="true" />
                ) : (
                  <CreditCard className="checkout-icon" aria-hidden="true" />
                )}
                <h1>{pending ? "Checking payment" : "Continue to Stripe"}</h1>
                <p>
                  {pending
                    ? "We’re waiting for payment verification. Please don’t pay again."
                    : `Pay ${bdt(checkout.price.totalMinor / 100)} on Stripe’s test checkout page. You’ll return here after payment.`}
                </p>
                {pending && <RentalStatus status="pending" />}
              </div>
              {countdown ? (
                <p className="checkout-deadline">
                  <Clock3 aria-hidden="true" />
                  Reservation time left{" "}
                  <strong role="timer" aria-live="off">
                    {remaining === undefined
                      ? "—"
                      : `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`}
                  </strong>
                </p>
              ) : (
                <p className="checkout-deadline">
                  The reservation window ended. Check the payment status for
                  this reference.
                </p>
              )}
              {error && (
                <p role="alert" className="field-error">
                  {error}
                </p>
              )}
              <div className="workspace-actions">
                {canOpen && (
                  <button
                    className={`button button-${pending ? "secondary" : "primary"}`}
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void run("open")}
                  >
                    {busy === "open"
                      ? "Opening checkout…"
                      : checkout.status === "processing" || attempted
                        ? "Resume checkout"
                        : "Open checkout"}{" "}
                    <ArrowRight aria-hidden="true" />
                  </button>
                )}
                {pending && (
                  <button
                    className="button button-primary"
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void run(cancelling ? "cancel" : "check")}
                  >
                    {busy === "check" || busy === "cancel"
                      ? "Checking status…"
                      : "Check status"}
                  </button>
                )}
                {canReturnToHandoff && (
                  <Link className="button button-secondary" href={path}>
                    Back to checkout
                  </Link>
                )}
                {!statusPage && !cancelling && (
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => void run("cancel")}
                  >
                    Cancel checkout
                  </button>
                )}
              </div>
              {canOpen && (
                <p className="checkout-test-note">
                  Stripe test mode uses test card details.
                </p>
              )}
            </>
          )}
        </section>
        <RentalSummary rental={checkout} />
      </div>
    </div>
  );
}
