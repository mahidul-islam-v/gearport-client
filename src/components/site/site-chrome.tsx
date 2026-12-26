import { ArrowUp } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Brand } from "./brand";
import { MobileMenu, PublicLinks, type PublicPage } from "./mobile-menu";
import { ThemeToggle } from "./theme";
import { accountHref } from "@/lib/return-path";

export function SiteHeader({
  page,
  returnTo,
  photo = false,
}: {
  page?: PublicPage;
  returnTo?: string;
  photo?: boolean;
}) {
  return (
    <header
      id="top"
      className={
        photo
          ? "site-header site-header-photo fixed-dark"
          : "site-header fixed-dark"
      }
    >
      <div className="wrap header-inner">
        <Brand />
        <nav className="desktop-nav" aria-label="Main navigation">
          <PublicLinks page={page} />
        </nav>
        <div className="header-actions">
          <ThemeToggle />
          <Link
            className="desktop-account header-login"
            href={accountHref("login", returnTo)}
            aria-current={page === "login" ? "page" : undefined}
          >
            Log in
          </Link>
          <Link
            className="button button-primary desktop-account header-register"
            href={accountHref("register", returnTo)}
            aria-current={page === "register" ? "page" : undefined}
          >
            Register
          </Link>
          <MobileMenu page={page} returnTo={returnTo} />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer fixed-dark">
      <div className="wrap footer-inner">
        <Brand footer />
        <nav aria-label="Footer navigation">
          <Link href="/equipment">All equipment</Link>
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/login">Log in</Link>
          <Link href="/register">Register</Link>
        </nav>
        <a
          className="icon-button back-top"
          href="#top"
          aria-label="Back to top"
        >
          <ArrowUp aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}

export function PublicShell({
  children,
  page,
  returnTo,
}: {
  children: ReactNode;
  page?: PublicPage;
  returnTo?: string;
}) {
  return (
    <>
      <SiteHeader page={page} returnTo={returnTo} />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
