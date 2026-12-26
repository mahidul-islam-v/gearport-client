import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { RetryListings } from "@/components/marketplace/retry-listings";
import { RentalStatus } from "@/components/transactions/rental-summary";
import {
  countLabel,
  monthLabel,
  type AdminOverview,
  type CustomerOverview,
  type OwnerOverview,
} from "@/features/dashboard/overview";
import { privateMarketplaceRequest } from "@/features/marketplace/api";
import {
  bdt,
  equipmentPath,
  rentalUnits,
  type Data,
} from "@/features/marketplace/equipment";
import { listingHref } from "@/features/marketplace/workspace";
import { bookingHref, type Booking } from "@/features/transactions/booking";
import { formatDate } from "@/lib/dates";
import type { Role } from "@/lib/identity";
import { OverviewChart } from "./overview-chart";
import { RecordName } from "./records";

function Metric({
  label,
  value,
  href,
  note,
}: {
  label: string;
  value: string | number;
  href?: string;
  note?: string;
}) {
  const content = (
    <>
      <span>{label}</span>
      <strong>{typeof value === "number" ? countLabel(value) : value}</strong>
      {note ? <small>{note}</small> : null}
    </>
  );
  return href ? (
    <Link className="overview-metric" href={href}>
      {content}
    </Link>
  ) : (
    <div className="overview-metric">{content}</div>
  );
}

function OverviewCounts({ rows }: { rows: [string, number][] }) {
  return (
    <dl className="overview-counts">
      {rows.map(([label, count]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{countLabel(count)}</dd>
        </div>
      ))}
    </dl>
  );
}

function NextRental({
  booking,
  role,
}: {
  booking: Booking | null;
  role: "customer" | "owner";
}) {
  const customer = role === "customer";
  const title = customer ? "Upcoming rental" : "Next rental";
  return (
    <section className="dashboard-panel overview-rental" aria-label={title}>
      <h2>{title}</h2>
      {booking ? (
        <>
          <div className="overview-rental-card">
            <Image
              className="overview-photo"
              src={booking.equipment.image.src}
              alt=""
              width={152}
              height={112}
            />
            <div className="overview-rental-copy">
              <small className="workspace-reference">{booking.reference}</small>
              <h3>{booking.equipment.name}</h3>
              <p>
                {customer
                  ? `${booking.equipment.area}, ${booking.equipment.city}`
                  : booking.customer.name}
              </p>
              <p>
                {formatDate(booking.start)} to {formatDate(booking.end)}
              </p>
              <strong>{bdt(booking.price.totalMinor / 100)}</strong>
              <div className="workspace-actions">
                <RentalStatus status={booking.paymentStatus} />
                <RentalStatus status={booking.status} />
              </div>
            </div>
          </div>
          <Link
            className="button button-secondary"
            href={bookingHref(role, undefined, booking.id)}
          >
            {customer ? "View rental details" : "View rental record"}
          </Link>
        </>
      ) : (
        <>
          <p>No upcoming rentals</p>
          {customer ? (
            <Link href="/equipment" className="button button-secondary">
              Browse equipment
            </Link>
          ) : null}
        </>
      )}
    </section>
  );
}

function CustomerDashboard({ data }: { data: CustomerOverview }) {
  const favorites = "/dashboard/customer/favorites";
  return (
    <>
      <NextRental booking={data.upcomingRental} role="customer" />
      <div className="overview-metrics">
        <Metric
          label="Upcoming rentals"
          value={data.upcomingRentals}
          href={bookingHref("customer")}
        />
        <Metric
          label="Completed rentals"
          value={data.completedRentals}
          href={`${bookingHref("customer")}?status=completed`}
        />
        <Metric label="Favorites" value={data.favorites} href={favorites} />
      </div>
      <section className="dashboard-panel" aria-labelledby="recent-favorites">
        <div className="overview-panel-heading">
          <h2 id="recent-favorites">Recently saved</h2>
          <Link href={favorites} className="button button-secondary">
            View favorites
          </Link>
        </div>
        {data.recentFavorites.length ? (
          <ul className="overview-favorites">
            {data.recentFavorites.map((item) => (
              <li key={item.id}>
                <Link href={equipmentPath(item.id)}>
                  <RecordName
                    image={item.image}
                    name={item.name}
                    id={`${bdt(item.price)} / ${rentalUnits[item.rentalType]}`}
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>No favorites yet</p>
        )}
      </section>
    </>
  );
}

function OwnerDashboard({ data }: { data: OwnerOverview }) {
  const month = monthLabel(
    data.monthlyEarnings[data.monthlyEarnings.length - 1].month,
    "long",
  );
  return (
    <>
      <div className="overview-metrics">
        <Metric
          label="Listed equipment"
          value={data.listedEquipment}
          href="/dashboard/owner/equipment"
        />
        <Metric
          label="Completed rentals"
          value={data.completedRentals}
          href={`${bookingHref("owner")}?status=completed`}
        />
        <Metric
          label="Total earnings"
          note="Completed rentals · All time"
          value={bdt(data.totalEarningsMinor / 100)}
        />
        <Metric
          label={`${month} earnings`}
          note="Completed rentals"
          value={bdt(data.currentMonthEarningsMinor / 100)}
        />
      </div>
      <div className="overview-grid">
        <OverviewChart
          title="Monthly earnings"
          unit={data.currency}
          points={data.monthlyEarnings.map(({ month, amountMinor }) => ({
            month,
            value: amountMinor / 100,
          }))}
        />
        <section className="dashboard-panel" aria-label="Listing status">
          <h2>Listing status</h2>
          <OverviewCounts
            rows={[
              ["Approved", data.listingStatuses.approved],
              ["Pending", data.listingStatuses.pending],
              ["Rejected", data.listingStatuses.rejected],
            ]}
          />
          <Link
            href="/dashboard/owner/equipment"
            className="button button-secondary"
          >
            Manage equipment
          </Link>
        </section>
      </div>
      <NextRental booking={data.nextRental} role="owner" />
    </>
  );
}

function AdminDashboard({ data }: { data: AdminOverview }) {
  const pending = data.nextPendingListing;
  const queue = listingHref(
    "admin",
    { q: "", status: "pending", page: 1 },
    pending?.id,
  );
  return (
    <>
      <div className="overview-metrics">
        <Metric
          label="Total users"
          value={data.totalUsers}
          href="/dashboard/admin/users"
        />
        <Metric
          label="Equipment"
          value={data.totalEquipment}
          href="/dashboard/admin/equipment"
        />
        <Metric
          label="Bookings"
          value={data.totalBookings}
          href={bookingHref("admin")}
        />
        <Metric
          label="Pending approvals"
          value={data.pendingApprovals}
          href={queue}
        />
      </div>
      <div className="overview-grid">
        <OverviewChart
          title="Monthly bookings"
          unit="Bookings"
          points={data.monthlyBookings.map(({ month, count }) => ({
            month,
            value: count,
          }))}
        />
        <section className="dashboard-panel" aria-label="Rental activity">
          <h2>Rental activity</h2>
          <OverviewCounts
            rows={[
              ["Completed", data.rentalActivity.completed],
              ["In progress", data.rentalActivity.inProgress],
              ["Confirmed", data.rentalActivity.confirmed],
              ["Cancelled", data.rentalActivity.cancelled],
            ]}
          />
          <Link href={bookingHref("admin")} className="button button-secondary">
            Manage rentals
          </Link>
        </section>
      </div>
      <div className="overview-grid">
        <section
          className="dashboard-panel overview-revenue"
          aria-label="Gross receipts"
        >
          <h2>Gross receipts</h2>
          <strong>{bdt(data.totalRevenueMinor / 100)}</strong>
          <p>
            Verified payments received all time, including paid bookings later
            cancelled.
          </p>
        </section>
        <section className="dashboard-panel" aria-label="Next in queue">
          <h2>Next in queue</h2>
          {pending ? (
            <>
              <RecordName
                image={pending.image}
                name={pending.name}
                id={pending.owner}
              />
              <Link href={queue} className="button button-primary">
                Review pending
              </Link>
            </>
          ) : (
            <p>No listings waiting for review</p>
          )}
        </section>
      </div>
    </>
  );
}

async function loadOverview<T>(role: Role, render: (data: T) => ReactNode) {
  const result = await privateMarketplaceRequest<Data<T>>(
    `/api/dashboard/${role}/overview`,
  );
  if (result.ok) return render(result.value.data);

  return (
    <section className="dashboard-panel">
      <h2>Overview unavailable</h2>
      {result.error.status === 403 ? (
        <>
          <p role="status">Your role no longer has access to this workspace.</p>
          <Link href="/dashboard" className="button button-primary">
            Go to my dashboard
          </Link>
        </>
      ) : (
        <>
          <p role="status">We couldn’t load your dashboard data.</p>
          <RetryListings />
        </>
      )}
    </section>
  );
}

export function WorkspaceOverview({ role }: { role: Role }) {
  if (role === "customer")
    return loadOverview<CustomerOverview>(role, (data) => (
      <CustomerDashboard data={data} />
    ));
  if (role === "owner")
    return loadOverview<OwnerOverview>(role, (data) => (
      <OwnerDashboard data={data} />
    ));
  return loadOverview<AdminOverview>(role, (data) => (
    <AdminDashboard data={data} />
  ));
}
