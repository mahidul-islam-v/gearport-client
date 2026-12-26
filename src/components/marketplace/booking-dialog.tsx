"use client";

import { ArrowRight, CalendarDays } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";

import { Dialog } from "@/components/ui/dialog";
import { bdt } from "@/features/marketplace/equipment";
import type { MarketplaceError } from "@/features/marketplace/response";
import {
  quoteCheckout,
  reserveCheckout,
} from "@/features/transactions/actions";
import {
  contactErrors,
  priceLine,
  selectionErrors,
  type BookingDraft,
  type DraftErrors,
  type Quote,
  type ReservationRequest,
} from "@/features/transactions/booking";
import { formatDate, formatDuration, inclusiveDays } from "@/lib/dates";
import { DateDialog } from "./date-dialog";

type Item = { id: string; name: string; area: string; city: string };
type Field = keyof BookingDraft;
type QuoteState =
  { key: string; data: Quote } | { key: string; error: MarketplaceError };

const fields: Field[] = [
  "start",
  "end",
  "quantity",
  "contactNumber",
  "deliveryAddress",
  "notes",
];

export function BookingDialog({
  item,
  initial,
  earliest,
  trigger,
  open,
  onClose,
}: {
  item: Item;
  initial: BookingDraft;
  earliest: string;
  trigger: RefObject<HTMLButtonElement | null>;
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [quoted, setQuoted] = useState<QuoteState>();
  const [revision, setRevision] = useState(0);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [notice, setNotice] = useState("");
  const [showDates, setShowDates] = useState(false);
  const [reserving, setReserving] = useState(false);
  const [attempt, setAttempt] = useState<ReservationRequest>();
  const submitLock = useRef(false);
  const datesTrigger = useRef<HTMLButtonElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const status = useRef<HTMLParagraphElement>(null);

  const { start, end } = draft;
  const quantity = Number(draft.quantity);
  const days = inclusiveDays(draft);
  const validSelection =
    Object.keys(selectionErrors(draft, earliest)).length === 0;
  const key = `${start}:${end}:${draft.quantity}:${revision}`;
  const result = quoted?.key === key ? quoted : undefined;
  const quote = result && "data" in result ? result.data : undefined;
  const quoteError = result && "error" in result ? result.error : undefined;
  const checking = validSelection && !result && !attempt;
  const shortage =
    quote && quote.availableQuantity < quantity
      ? quote.availableQuantity === 0
        ? "No units available for these dates. Choose different dates."
        : `Only ${quote.availableQuantity} ${quote.availableQuantity === 1 ? "unit is" : "units are"} available for these dates.`
      : "";

  useEffect(() => {
    if (!open || !validSelection || attempt) return;
    let ignore = false;
    const delay = window.setTimeout(async () => {
      try {
        const response = await quoteCheckout({
          equipmentId: item.id,
          start,
          end,
          quantity,
        });
        if (!ignore)
          setQuoted(
            response.ok
              ? { key, data: response.value.data }
              : { key, error: response.error },
          );
      } catch {
        if (!ignore)
          setQuoted({
            key,
            error: {
              status: 503,
              code: "SERVICE_UNAVAILABLE",
              message: "The quote is temporarily unavailable.",
              details: [],
            },
          });
      }
    }, 300);
    return () => {
      ignore = true;
      window.clearTimeout(delay);
    };
  }, [attempt, end, item.id, key, open, quantity, start, validSelection]);

  function refreshQuote() {
    setRevision((previous) => previous + 1);
  }

  function update(field: Field, value: string) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setNotice("");
    if (field === "start" || field === "end" || field === "quantity")
      setQuoted(undefined);
  }

  function focusField(fieldErrors: DraftErrors) {
    const first = fields.find((field) => fieldErrors[field]);
    if (first) {
      const field = form.current?.elements.namedItem(first);
      if (field instanceof HTMLElement) field.focus();
    } else {
      status.current?.focus();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current) return;
    let payload = attempt;
    if (!payload) {
      const problems: DraftErrors = {
        ...selectionErrors(draft, earliest),
        ...contactErrors(draft),
        ...(shortage ? { quantity: shortage } : {}),
      };
      setErrors(problems);
      if (Object.keys(problems).length) {
        setNotice("Check your booking");
        focusField(problems);
        return;
      }
      if (!quote) {
        focusField({});
        return;
      }
      const { rentalType, unitPriceMinor, totalMinor } = quote.price;
      payload = {
        equipmentId: item.id,
        start,
        end,
        quantity,
        contactNumber: draft.contactNumber.trim(),
        deliveryAddress: draft.deliveryAddress.trim(),
        notes: draft.notes.trim(),
        expected: { rentalType, unitPriceMinor, totalMinor },
        requestId: crypto.randomUUID(),
      };
    }
    submitLock.current = true;
    setReserving(true);
    setNotice("");
    let navigating = false;
    try {
      const response = await reserveCheckout(payload);
      if (response.ok) {
        const checkout = response.value.data;
        const suffix = checkout.status === "active" ? "" : "/status";
        navigating = true;
        router.push(`/checkout/${checkout.id}${suffix}`);
        return;
      }
      const { error } = response;
      if (error.status >= 500) {
        setAttempt(payload);
        setNotice(
          "We couldn't confirm the reservation. Retry the same request.",
        );
        return;
      }
      setAttempt(undefined);
      const fieldErrors: DraftErrors = {};
      for (const detail of error.details) {
        const field = fields.find((name) => name === detail.field);
        if (field) fieldErrors[field] = detail.message;
      }
      if (error.code === "INSUFFICIENT_INVENTORY")
        fieldErrors.quantity = "Stock changed. Review the available quantity.";
      setErrors(fieldErrors);
      if (
        error.code === "PRICE_CHANGED" ||
        error.code === "INSUFFICIENT_INVENTORY" ||
        error.code === "CHECKOUT_TOTAL_UNSUPPORTED"
      )
        refreshQuote();
      setNotice(error.message);
      requestAnimationFrame(() => focusField(fieldErrors));
    } catch {
      setAttempt(payload);
      setNotice("We couldn't confirm the reservation. Retry the same request.");
    } finally {
      if (!navigating) {
        setReserving(false);
        submitLock.current = false;
      }
    }
  }

  function fieldProps(field: Field) {
    const invalid = errors[field] || (field === "quantity" ? shortage : "");
    return {
      name: field,
      value: draft[field],
      "aria-invalid": Boolean(invalid) || undefined,
      "aria-describedby": invalid ? `booking-error-${field}` : undefined,
    };
  }

  function fieldError(field: Field) {
    const error = errors[field] || (field === "quantity" ? shortage : "");
    return error ? (
      <span id={`booking-error-${field}`} className="field-error">
        {error}
      </span>
    ) : null;
  }

  if (!open) return null;

  return (
    <Dialog
      title="Book equipment"
      variant="booking"
      trigger={trigger}
      onClose={onClose}
      dismissible={!reserving}
    >
      <form ref={form} className="booking-form" noValidate onSubmit={submit}>
        <div className="booking-scroll">
          <div className="booking-grid">
            <div className="booking-fields">
              <p
                ref={status}
                className="field-error"
                role="alert"
                tabIndex={-1}
                hidden={!notice && !quoteError}
              >
                {notice || quoteError?.message}
              </p>
              {Object.values(errors).some(Boolean) && (
                <button
                  type="button"
                  className="button button-secondary booking-correct"
                  onClick={() => focusField(errors)}
                >
                  Correct details
                </button>
              )}
              <fieldset
                className="booking-fields"
                disabled={reserving || Boolean(attempt)}
              >
                <legend className="sr-only">Rental and delivery details</legend>
                <div className="booking-dates">
                  <label className="form-field">
                    Start date
                    <input
                      {...fieldProps("start")}
                      type="date"
                      required
                      min={earliest}
                      onChange={(event) => update("start", event.target.value)}
                    />
                    {fieldError("start")}
                  </label>
                  <label className="form-field">
                    End date
                    <input
                      {...fieldProps("end")}
                      type="date"
                      required
                      min={start || earliest}
                      onChange={(event) => update("end", event.target.value)}
                    />
                    {fieldError("end")}
                  </label>
                </div>
                <div className="booking-date-note">
                  <p>Both dates count toward the rental.</p>
                  <button
                    type="button"
                    className="button button-secondary"
                    ref={datesTrigger}
                    aria-haspopup="dialog"
                    onClick={() => setShowDates(true)}
                  >
                    <CalendarDays aria-hidden="true" /> Open calendar
                  </button>
                </div>
                <label className="form-field booking-quantity">
                  Quantity
                  <input
                    {...fieldProps("quantity")}
                    type="number"
                    required
                    min={1}
                    max={999}
                    step={1}
                    onChange={(event) => update("quantity", event.target.value)}
                  />
                  {fieldError("quantity")}
                </label>
                <label className="form-field">
                  Contact number
                  <input
                    {...fieldProps("contactNumber")}
                    type="tel"
                    autoComplete="tel"
                    required
                    maxLength={32}
                    onChange={(event) =>
                      update("contactNumber", event.target.value)
                    }
                  />
                  {fieldError("contactNumber")}
                </label>
                <label className="form-field">
                  Delivery address
                  <textarea
                    {...fieldProps("deliveryAddress")}
                    autoComplete="street-address"
                    required
                    maxLength={500}
                    rows={2}
                    onChange={(event) =>
                      update("deliveryAddress", event.target.value)
                    }
                  />
                  {fieldError("deliveryAddress")}
                </label>
                <label className="form-field">
                  Notes (optional)
                  <textarea
                    {...fieldProps("notes")}
                    maxLength={1000}
                    rows={2}
                    onChange={(event) => update("notes", event.target.value)}
                  />
                  {fieldError("notes")}
                </label>
              </fieldset>
            </div>
            <section className="booking-summary">
              <h3>Rental summary</h3>
              <strong>{item.name}</strong>
              <p>
                {item.area}, {item.city}
              </p>
              {days > 0 && (
                <p>
                  {formatDate(start)} to {formatDate(end)} ·{" "}
                  {formatDuration(days)}
                </p>
              )}
              <div role="status" className="booking-quote">
                {checking && (
                  <>
                    <strong>Checking availability…</strong>
                    <p>Your dates and address will stay in the form.</p>
                  </>
                )}
                {quote && (
                  <>
                    <p>{quote.availableQuantity} available for these dates</p>
                    <p>{priceLine(quote.price, quantity)}</p>
                  </>
                )}
                {!validSelection && (
                  <p>Enter rental dates and quantity for a quote.</p>
                )}
              </div>
              {quoteError &&
                quoteError.code !== "CHECKOUT_TOTAL_UNSUPPORTED" && (
                  <button
                    type="button"
                    className="button button-secondary"
                    onClick={refreshQuote}
                  >
                    Check availability again
                  </button>
                )}
            </section>
          </div>
        </div>
        <div className="booking-footer">
          <div>
            <span>Total</span>
            <strong>{quote ? bdt(quote.price.totalMinor / 100) : "—"}</strong>
          </div>
          <button
            type="submit"
            className="button button-primary"
            disabled={reserving || checking}
          >
            {reserving
              ? "Reserving equipment…"
              : attempt
                ? "Retry reservation"
                : "Continue to Stripe"}
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </form>
      {showDates && (
        <DateDialog
          value={{ start, end }}
          earliest={earliest}
          trigger={datesTrigger}
          onClose={() => setShowDates(false)}
          onApply={(range) => {
            update("start", range.start);
            update("end", range.end);
            setShowDates(false);
          }}
        />
      )}
    </Dialog>
  );
}
