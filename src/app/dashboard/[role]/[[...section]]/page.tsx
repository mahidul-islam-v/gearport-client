import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AccountNotice } from "@/components/site/account-notice";
import { LogoutButton } from "@/components/site/account-links";
import { Brand } from "@/components/site/brand";
import { DashboardNav } from "@/components/site/dashboard-nav";
import { PublicShell } from "@/components/site/site-chrome";
import { ThemeToggle } from "@/components/site/theme";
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
}: {
  params: Promise<{ role: string; section?: string[] }>;
}) {
  const [{ role, section = [] }, session] = await Promise.all([
    params,
    readSession(),
  ]);
  if (!isRole(role) || section.length > 1) notFound();
  const active = section[0] ?? "";
  const entry = links[role].find((link) => link.section === active);
  if (!entry) notFound();

  const path = dashboardHref(role);
  if (!session)
    redirect(accountHref("login", active ? `${path}/${active}` : path));
  if (session.user.role !== role) {
    return (
      <PublicShell>
        <AccountNotice />
        <div className="wrap dashboard-restricted">
          <h1>Access restricted</h1>
          <p>This workspace is available to {roleLabel[role]} accounts.</p>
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

  const profile =
    active === "profile" ? await readAccountProfile(session.user.id) : null;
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
          <span className="account-role">{roleLabel[role]}</span>
          <span className="dashboard-name">{session.user.name}</span>
          <ThemeToggle />
          <LogoutButton className="button button-secondary" />
        </header>
        <AccountNotice />
        <h1>
          {active
            ? entry.label
            : role === "admin"
              ? "Platform overview"
              : "Overview"}
        </h1>
        {active === "profile" ? (
          <section className="dashboard-panel" aria-label="Account details">
            {profile ? (
              <dl>
                <div>
                  <dt>Full name</dt>
                  <dd>{profile.name}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div>
                  <dt>Role</dt>
                  <dd>{roleLabel[profile.role]}</dd>
                </div>
              </dl>
            ) : (
              <p role="status">
                Your profile is temporarily unavailable. Reload to try again.
              </p>
            )}
          </section>
        ) : !active ? (
          <section className="dashboard-panel" aria-label="Workspace">
            <h2>{roleLabel[role]} workspace</h2>
            <Link className="button button-secondary" href="/equipment">
              Browse equipment
            </Link>
          </section>
        ) : null}
      </main>
    </div>
  );
}
