"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { Dialog } from "@/components/ui/dialog";
import { AccountLinks, useAccountRole } from "./account-links";
import { ThemeToggle } from "./theme";
import type { Role } from "@/lib/identity";

export type PublicPage = "home" | "equipment" | "login" | "register";

export function PublicLinks({
  page,
  onNavigate,
}: {
  page?: PublicPage;
  onNavigate?: () => void;
}) {
  return (
    <>
      <Link
        href="/"
        aria-current={page === "home" ? "page" : undefined}
        onClick={onNavigate}
      >
        Home
      </Link>
      <Link
        href="/equipment"
        aria-current={page === "equipment" ? "page" : undefined}
        onClick={onNavigate}
      >
        All equipment
      </Link>
      <Link href="/#how-it-works" onClick={onNavigate}>
        How it works
      </Link>
    </>
  );
}

export function MobileMenu({
  page,
  returnTo,
  role,
}: {
  page?: PublicPage;
  returnTo?: string;
  role?: Role;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  return (
    <>
      <button
        ref={trigger}
        className="icon-button mobile-menu-toggle"
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Menu aria-hidden="true" />
      </button>
      {open ? (
        <Dialog title="Menu" trigger={trigger} onClose={close} variant="menu">
          <nav className="mobile-links" aria-label="Main navigation">
            <PublicLinks page={page} onNavigate={close} />
            <AccountLinks
              place="mobile"
              role={role}
              returnTo={returnTo}
              onNavigate={close}
            />
          </nav>
        </Dialog>
      ) : null}
    </>
  );
}

export function HeaderAccounts({
  page,
  returnTo,
}: {
  page?: PublicPage;
  returnTo?: string;
}) {
  const role = useAccountRole();
  return (
    <div className="header-actions">
      <ThemeToggle />
      <AccountLinks place="desktop" role={role} returnTo={returnTo} />
      <MobileMenu page={page} returnTo={returnTo} role={role} />
    </div>
  );
}
