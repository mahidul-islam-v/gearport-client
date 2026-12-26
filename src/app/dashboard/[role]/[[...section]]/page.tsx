import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { AccountNotice } from "@/components/site/account-notice";
import { LogoutButton } from "@/components/site/account-links";
import { Brand } from "@/components/site/brand";
import { DashboardNav } from "@/components/site/dashboard-nav";
import { PublicShell } from "@/components/site/site-chrome";
import { ThemeToggle } from "@/components/site/theme";
import {
  WorkspaceBooking,
  WorkspaceBookings,
} from "@/components/workspace/bookings";
import { DashboardHeading } from "@/components/workspace/dashboard-heading";
import { WorkspaceFeedback } from "@/components/workspace/feedback";
import { ListingForm } from "@/components/workspace/listing-form";
import { WorkspaceOverview } from "@/components/workspace/overview";
import { WorkspaceProfileForm } from "@/components/workspace/profile";
import { WorkspaceFailure } from "@/components/workspace/records";
import { WorkspaceUsers } from "@/components/workspace/users";
import { WorkspaceAvatar } from "@/components/workspace/workspace-avatar";
import {
  WorkspaceFavorites,
  WorkspaceListing,
  WorkspaceListings,
} from "@/components/workspace/listings";
import { readUsersQuery, usersHref } from "@/features/dashboard/users";
import { publicUploadOrigin } from "@/features/marketplace/api";
import {
  equipmentIdPattern,
  queryString,
  readPage,
  type QueryParams,
} from "@/features/marketplace/equipment";
import {
  listingHref,
  readListingQuery,
} from "@/features/marketplace/workspace";
import {
  bookingHref,
  bookingSections,
  readBookingQuery,
  recordIdPattern,
} from "@/features/transactions/booking";
import { readAccountProfile } from "@/lib/account-profile";
import { readSession } from "@/lib/auth-server";
import { dashboardHref, isRole, roleLabel, type Role } from "@/lib/identity";
import { accountHref } from "@/lib/return-path";

export const metadata: Metadata = { title: "Dashboard" };

const links: Record<Role, readonly { section: string; label: string }[]> = {
  customer: [
    { section: "", label: "Overview" },
    { section: "rentals", label: "My rentals" },
    { section: "favorites", label: "Favorites" },
    { section: "profile", label: "My profile" },
  ],
  owner: [
    { section: "", label: "Overview" },
    { section: "add-equipment", label: "Add equipment" },
    { section: "equipment", label: "My equipment" },
    { section: "rental-history", label: "Rental history" },
    { section: "profile", label: "My profile" },
  ],
  admin: [
    { section: "", label: "Overview" },
    { section: "users", label: "All users" },
    { section: "equipment", label: "All equipment" },
    { section: "rentals", label: "All rentals" },
    { section: "profile", label: "My profile" },
  ],
};

export default async function Dashboard({
  params,
  searchParams,
}: {
  params: Promise<{ role: string; section?: string[] }>;
  searchParams: Promise<QueryParams>;
}) {
  const [{ role, section = [] }, query, session] = await Promise.all([
    params,
    searchParams,
    readSession(),
  ]);
  if (!isRole(role) || section.length > 3) notFound();
  const active = section[0] ?? "";
  const id = section[1];
  const edit = section[2] === "edit";
  const entry = links[role].find((link) => link.section === active);
  if (!entry) notFound();
  const rentals = active === bookingSections[role];
  if (id) {
    const valid = rentals
      ? section.length === 2 && recordIdPattern.test(id)
      : active === "equipment" &&
        role !== "customer" &&
        equipmentIdPattern.test(id) &&
        (section.length !== 3 || edit);
    if (!valid) notFound();
  }

  const path = dashboardHref(role);
  const listings = readListingQuery(query);
  const bookingQuery = readBookingQuery(query);
  const favoritesPage = readPage(query.page);
  const users = readUsersQuery(query);
  if (!session) {
    const destination =
      active === "equipment" && role !== "customer"
        ? listingHref(role, listings, id, edit)
        : rentals
          ? bookingHref(role, bookingQuery, id)
          : active === "favorites"
            ? `${path}/favorites${queryString({ page: favoritesPage > 1 ? String(favoritesPage) : "" })}`
            : active === "users" && role === "admin"
              ? usersHref(users)
              : active
                ? `${path}/${active}`
                : path;
    redirect(accountHref("login", destination));
  }
  if (session.user.role !== role) {
    return (
      <PublicShell>
        <AccountNotice />
        <div className="wrap dashboard-restricted">
          <h1>Access restricted</h1>
          <p>This workspace is available to {roleLabel[role]} accounts.</p>
          <p>Your current role is {roleLabel[session.user.role]}.</p>
          <Link className="button button-primary" href="/dashboard">
            Go to my dashboard
          </Link>
          <Link className="button button-secondary" href="/equipment">
            Back to equipment
          </Link>
        </div>
      </PublicShell>
    );
  }

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-rail fixed-dark">
        <Brand />
        <DashboardNav
          label={roleLabel[role]}
          path={path}
          active={active}
          links={links[role]}
        />
      </aside>
      <main id="main-content" tabIndex={-1} className="dashboard-main">
        <header className="dashboard-account">
          <WorkspaceAvatar
            name={session.user.name}
            image={session.user.image}
          />
          <span className="account-role">{roleLabel[role]}</span>
          <span className="dashboard-name">{session.user.name}</span>
          <ThemeToggle />
          <LogoutButton className="button button-secondary" />
        </header>
        <AccountNotice />
        <div className="overview-panel-heading">
          <DashboardHeading
            bookingPage={
              rentals && !id ? bookingHref(role, bookingQuery) : undefined
            }
          >
            {id
              ? rentals
                ? role === "customer"
                  ? "Rental details"
                  : `Booking GP-${id.toUpperCase()}`
                : edit
                  ? "Edit equipment"
                  : role === "admin"
                    ? "Review listing"
                    : "Listing details"
              : active
                ? entry.label
                : role === "admin"
                  ? "Platform overview"
                  : "Overview"}
          </DashboardHeading>
          {!active && role === "owner" ? (
            <Link
              className="button button-primary"
              href={`${path}/add-equipment`}
            >
              Add equipment
            </Link>
          ) : null}
        </div>
        <WorkspaceFeedback />
        {active === "profile" ? (
          <Suspense
            fallback={
              <p className="dashboard-panel" role="status">
                Loading profile…
              </p>
            }
          >
            <DashboardProfile id={session.user.id} />
          </Suspense>
        ) : active === "users" && role === "admin" ? (
          <Suspense
            fallback={
              <p className="dashboard-panel" role="status">
                Loading users…
              </p>
            }
          >
            <WorkspaceUsers query={users} />
          </Suspense>
        ) : rentals ? (
          <Suspense
            key={bookingHref(role, bookingQuery, id)}
            fallback={
              <p className="dashboard-panel" role="status">
                Loading rentals…
              </p>
            }
          >
            {id ? (
              <WorkspaceBooking role={role} id={id} query={bookingQuery} />
            ) : (
              <WorkspaceBookings role={role} query={bookingQuery} />
            )}
          </Suspense>
        ) : active === "equipment" && role !== "customer" ? (
          <Suspense
            fallback={
              <p className="dashboard-panel" role="status">
                Loading equipment…
              </p>
            }
          >
            {id ? (
              <WorkspaceListing
                role={role}
                id={id}
                query={listings}
                edit={edit}
              />
            ) : (
              <WorkspaceListings role={role} query={listings} />
            )}
          </Suspense>
        ) : active === "add-equipment" && role === "owner" ? (
          <ListingForm
            role={role}
            owner={session.user.name}
            uploadOrigin={publicUploadOrigin()}
            back={`${path}/equipment`}
          />
        ) : active === "favorites" && role === "customer" ? (
          <Suspense
            fallback={
              <p className="dashboard-panel" role="status">
                Loading favorites…
              </p>
            }
          >
            <WorkspaceFavorites page={favoritesPage} />
          </Suspense>
        ) : !active ? (
          <Suspense
            fallback={
              <p className="dashboard-panel" role="status">
                Loading overview…
              </p>
            }
          >
            <WorkspaceOverview role={role} />
          </Suspense>
        ) : null}
      </main>
    </div>
  );
}

async function DashboardProfile({ id }: { id: string }) {
  const profile = await readAccountProfile(id);
  return profile.ok ? (
    <WorkspaceProfileForm profile={profile.value} />
  ) : (
    <WorkspaceFailure error={profile.error} />
  );
}
