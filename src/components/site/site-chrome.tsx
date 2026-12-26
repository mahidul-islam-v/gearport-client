import { ArrowUp } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { FooterAccounts } from "./account-links";
import { Brand } from "./brand";
import { HeaderAccounts, PublicLinks, type PublicPage } from "./mobile-menu";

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
        <HeaderAccounts page={page} returnTo={returnTo} />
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
          <FooterAccounts />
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
