"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { Dialog } from "@/components/ui/dialog";
import { accountHref } from "@/lib/return-path";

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
}: {
  page?: PublicPage;
  returnTo?: string;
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
            <Link
              href={accountHref("login", returnTo)}
              aria-current={page === "login" ? "page" : undefined}
              onClick={close}
            >
              Log in
            </Link>
            <Link
              className="button button-primary"
              href={accountHref("register", returnTo)}
              aria-current={page === "register" ? "page" : undefined}
              onClick={close}
            >
              Register
            </Link>
          </nav>
        </Dialog>
      ) : null}
    </>
  );
}
