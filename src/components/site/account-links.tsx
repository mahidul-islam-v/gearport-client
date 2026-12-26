"use client";

import Link from "next/link";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";
import { dashboardHref, isRole, roleLabel, type Role } from "@/lib/identity";
import { accountHref } from "@/lib/return-path";

export function useAccountRole() {
  const { data } = authClient.useSession();
  return isRole(data?.user.role) ? data.user.role : undefined;
}

export function LogoutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function signOut() {
    setBusy(true);
    setError(false);
    try {
      const result = await authClient.signOut();
      if (result.data?.success) {
        window.location.replace("/");
        return;
      }
    } catch {
      // A failed sign-out keeps the active page and offers another attempt.
    }
    setBusy(false);
    setError(true);
  }

  return (
    <>
      <button
        className={className}
        type="button"
        disabled={busy}
        onClick={signOut}
      >
        {busy ? "Logging out…" : "Log out"}
      </button>
      {error ? (
        <span className="logout-error" role="alert">
          Could not log out. Try again.
        </span>
      ) : null}
    </>
  );
}

export function AccountLinks({
  role,
  place,
  returnTo,
  onNavigate,
}: {
  role?: Role;
  place: "desktop" | "mobile" | "footer";
  returnTo?: string;
  onNavigate?: () => void;
}) {
  const desktop = place === "desktop";
  if (role) {
    return (
      <>
        {place !== "footer" ? (
          <span className={`account-role${desktop ? " desktop-account" : ""}`}>
            {roleLabel[role]}
          </span>
        ) : null}
        <Link
          className={
            desktop ? "button button-primary desktop-account" : undefined
          }
          href={dashboardHref(role)}
          onClick={onNavigate}
        >
          Dashboard
        </Link>
        <LogoutButton
          className={`logout-link${desktop ? " desktop-account" : ""}`}
        />
      </>
    );
  }
  return (
    <>
      <Link
        className={desktop ? "desktop-account header-login" : undefined}
        href={accountHref("login", returnTo)}
        onClick={onNavigate}
      >
        Log in
      </Link>
      <Link
        className={
          desktop
            ? "button button-primary desktop-account header-register"
            : place === "mobile"
              ? "button button-primary"
              : undefined
        }
        href={accountHref("register", returnTo)}
        onClick={onNavigate}
      >
        Register
      </Link>
    </>
  );
}

export function FooterAccounts() {
  const role = useAccountRole();
  return <AccountLinks place="footer" role={role} />;
}
