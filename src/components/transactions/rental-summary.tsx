import { bdt } from "@/features/marketplace/equipment";
import {
  priceLine,
  type BookingStatus,
  type Rental,
} from "@/features/transactions/booking";
import { formatDate, formatDuration } from "@/lib/dates";

export function RentalSummary({ rental }: { rental: Rental }) {
  const { equipment, price, quantity, reference, start, end } = rental;
  return (
    <section className="booking-summary checkout-summary">
      <h2>Rental summary</h2>
      <div>
        <strong>{equipment.name}</strong>
        <p>
          {equipment.area}, {equipment.city}
        </p>
      </div>
      <dl className="rental-facts">
        <div>
          <dt>Reference</dt>
          <dd>{reference}</dd>
        </div>
        <div>
          <dt>Rental dates</dt>
          <dd>
            {formatDate(start)} to {formatDate(end)}
          </dd>
        </div>
        <div>
          <dt>Duration</dt>
          <dd>{formatDuration(price.durationDays)}</dd>
        </div>
        <div>
          <dt>Quantity</dt>
          <dd>{quantity}</dd>
        </div>
      </dl>
      <p>{priceLine(price, quantity)}</p>
      <div className="rental-total">
        <span>Total</span>
        <strong>{bdt(price.totalMinor / 100)}</strong>
      </div>
    </section>
  );
}

export function RentalStatus({
  status,
}: {
  status: BookingStatus | "paid" | "pending" | "unpaid" | null;
}) {
  const label = status
    ? status[0].toUpperCase() + status.slice(1)
    : "Unavailable";
  return (
    <span className="rental-status" data-status={status ?? undefined}>
      {label}
    </span>
  );
}
