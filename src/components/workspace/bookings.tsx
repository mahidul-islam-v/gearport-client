import Form from "next/form";
import Link from "next/link";

import { RetryListings } from "@/components/marketplace/retry-listings";
import { RentalStatus } from "@/components/transactions/rental-summary";
import { privateMarketplaceRequest } from "@/features/marketplace/api";
import {
  bdt,
  queryString,
  type Data,
  type Page,
} from "@/features/marketplace/equipment";
import type { MarketplaceError } from "@/features/marketplace/response";
import {
  bookingHref,
  bookingStatuses,
  priceLine,
  type Booking,
  type BookingDetail,
  type BookingQuery,
} from "@/features/transactions/booking";
import { formatDate, formatDuration } from "@/lib/dates";
import type { Role } from "@/lib/identity";
import { BookingStatusForm } from "./booking-status-form";
import { RecordName, WorkspacePager, WorkspaceTable } from "./records";

const bookedDate = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Asia/Dhaka",
});
const titles: Record<Role, string> = {
  customer: "My rentals",
  owner: "Rental history",
  admin: "All rentals",
};

function BookingFailure({ error }: { error: MarketplaceError }) {
  if (error.status === 404)
    return (
      <p className="dashboard-panel" role="status">
        This rental is unavailable for your account.
      </p>
    );
  if (error.status === 403 || error.status === 401)
    return (
      <p className="dashboard-panel" role="status">
        {error.message}
      </p>
    );
  return (
    <div className="workspace-empty">
      <p role="status">We couldn’t load the rental information.</p>
      <RetryListings />
    </div>
  );
}

export async function WorkspaceBookings({
  role,
  query,
}: {
  role: Role;
  query: BookingQuery;
}) {
  const path = bookingHref(role);
  const params = queryString({ ...query, page: String(query.page) });
  const result = await privateMarketplaceRequest<Page<Booking>>(
    `/api/${role}/bookings${params}`,
  );
  const customer = role === "customer";
  const columns = [
    ...(!customer ? ["Customer"] : []),
    "Equipment",
    ...(role === "admin" ? ["Owner"] : []),
    ...(customer ? ["Start date", "End date", "Booked on"] : ["Rental period"]),
    "Total",
    "Payment",
    "Booking",
    "Action",
  ];
  const filtered = Boolean(query.q || query.status);
  return (
    <section className="dashboard-panel booking-list" aria-label={titles[role]}>
      <Form
        action={path}
        className="workspace-filters booking-filters"
        key={`${query.q}:${query.status}:${query.sort}`}
      >
        <label className="form-field">
          Search
          <input
            type="search"
            name="q"
            maxLength={120}
            placeholder={
              customer
                ? "Search by equipment name"
                : "Search by customer, equipment or booking ID"
            }
            defaultValue={query.q}
          />
        </label>
        <label className="form-field">
          Booking status
          <select name="status" defaultValue={query.status}>
            <option value="">All statuses</option>
            {bookingStatuses.map((value) => (
              <option key={value} value={value}>
                {value[0].toUpperCase() + value.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Sort by
          <select name="sort" defaultValue={query.sort}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </label>
        <button type="submit" className="button button-secondary">
          Search
        </button>
      </Form>
      {!result.ok ? (
        <BookingFailure error={result.error} />
      ) : (
        <>
          {result.value.data.length ? (
            <WorkspaceTable
              label={titles[role]}
              columns={columns}
              sort={
                customer
                  ? {
                      column: "Booked on",
                      direction:
                        query.sort === "newest" ? "descending" : "ascending",
                    }
                  : undefined
              }
              rows={result.value.data.map((booking) => ({
                id: booking.id,
                cells: [
                  ...(!customer
                    ? [
                        <div key="customer">
                          <strong>{booking.customer.name}</strong>
                          <small className="workspace-reference">
                            {booking.reference}
                          </small>
                        </div>,
                      ]
                    : []),
                  <div key="equipment">
                    <RecordName
                      image={booking.equipment.image}
                      name={booking.equipment.name}
                      id={customer ? booking.reference : booking.equipment.id}
                    />
                    <small className="workspace-reference">
                      {booking.quantity}{" "}
                      {booking.quantity === 1 ? "unit" : "units"}
                    </small>
                  </div>,
                  ...(role === "admin" ? [booking.owner.name] : []),
                  ...(customer
                    ? [
                        formatDate(booking.start),
                        formatDate(booking.end),
                        bookedDate.format(new Date(booking.bookedAt)),
                      ]
                    : [
                        <div key="period">
                          {formatDate(booking.start)} to{" "}
                          {formatDate(booking.end)}
                          <small className="workspace-reference">
                            {formatDuration(booking.price.durationDays)}
                          </small>
                        </div>,
                      ]),
                  <span key="total" className="booking-table-amount">
                    {bdt(booking.price.totalMinor / 100)}
                  </span>,
                  <RentalStatus key="payment" status={booking.paymentStatus} />,
                  <RentalStatus key="booking" status={booking.status} />,
                  <Link
                    key="action"
                    className="button button-secondary"
                    href={bookingHref(role, query, booking.id)}
                    prefetch={false}
                    aria-label={`${customer ? "View details for" : "View rental"} ${booking.reference}`}
                  >
                    {customer ? "View details" : "View rental"}
                  </Link>,
                ],
              }))}
            />
          ) : (
            <div className="workspace-empty">
              <h2>
                {result.value.pagination.totalItems
                  ? "No rentals on this page"
                  : filtered
                    ? "No matching rentals"
                    : "No rentals yet"}
              </h2>
              {filtered && (
                <Link className="button button-secondary" href={path}>
                  Clear filters
                </Link>
              )}
              {customer && !filtered && !result.value.pagination.totalItems && (
                <Link className="button button-primary" href="/equipment">
                  Browse equipment
                </Link>
              )}
            </div>
          )}
          <WorkspacePager
            pagination={result.value.pagination}
            href={(page) =>
              `${bookingHref(role, { ...query, page })}#dashboard-heading`
            }
          />
        </>
      )}
    </section>
  );
}

export async function WorkspaceBooking({
  role,
  id,
  query,
}: {
  role: Role;
  id: string;
  query: BookingQuery;
}) {
  const result = await privateMarketplaceRequest<Data<BookingDetail>>(
    `/api/${role}/bookings/${id}`,
  );
  const back = bookingHref(role, query);
  return (
    <>
      <Link
        className="button button-secondary booking-back"
        href={result.ok ? `${back}#record-${id}` : back}
      >
        {role === "customer"
          ? "Back to my rentals"
          : role === "owner"
            ? "Back to rental history"
            : "Back to all rentals"}
      </Link>
      {!result.ok ? (
        <BookingFailure error={result.error} />
      ) : (
        <BookingRecord booking={result.value.data} role={role} back={back} />
      )}
    </>
  );
}

function BookingRecord({
  booking,
  role,
  back,
}: {
  booking: BookingDetail;
  role: Role;
  back: string;
}) {
  const { reference, equipment, price, quantity } = booking;
  return (
    <div className="booking-record-grid">
      <section className="dashboard-panel booking-record">
        <RecordName
          image={equipment.image}
          name={equipment.name}
          id={reference}
        />
        <p>
          {equipment.area}, {equipment.city}
        </p>
        <dl className="rental-facts">
          {role !== "customer" && (
            <div>
              <dt>Customer</dt>
              <dd>{booking.customer.name}</dd>
            </div>
          )}
          <div>
            <dt>Owner</dt>
            <dd>{booking.owner.name}</dd>
          </div>
          <div>
            <dt>Booked on</dt>
            <dd>{bookedDate.format(new Date(booking.bookedAt))}</dd>
          </div>
          <div>
            <dt>Start date</dt>
            <dd>{formatDate(booking.start)}</dd>
          </div>
          <div>
            <dt>End date</dt>
            <dd>{formatDate(booking.end)}</dd>
          </div>
          <div>
            <dt>Duration</dt>
            <dd>{formatDuration(price.durationDays)}</dd>
          </div>
          <div>
            <dt>Quantity</dt>
            <dd>{quantity}</dd>
          </div>
          <div>
            <dt>Contact number</dt>
            <dd>{booking.contactNumber}</dd>
          </div>
          <div>
            <dt>Delivery address</dt>
            <dd>{booking.deliveryAddress}</dd>
          </div>
          {booking.notes && (
            <div>
              <dt>Notes</dt>
              <dd>{booking.notes}</dd>
            </div>
          )}
        </dl>
        <p>Both dates count toward the rental.</p>
      </section>
      <section className="dashboard-panel booking-record">
        <h2>Payment summary</h2>
        <p>{priceLine(price, quantity)}</p>
        <div className="rental-total">
          <span>Total</span>
          <strong>{bdt(price.totalMinor / 100)}</strong>
        </div>
        <dl className="rental-facts">
          <div>
            <dt>Payment status</dt>
            <dd>
              <RentalStatus status={booking.paymentStatus} />
            </dd>
          </div>
          <div>
            <dt>Booking status</dt>
            <dd>
              <RentalStatus status={booking.status} />
            </dd>
          </div>
        </dl>
        {role === "admin" && booking.allowedTransitions?.length ? (
          <BookingStatusForm
            id={booking.id}
            reference={reference}
            current={booking.status}
            allowed={booking.allowedTransitions}
            back={back}
          />
        ) : null}
      </section>
    </div>
  );
}
