"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

import { Dialog } from "@/components/ui/dialog";

export function DashboardNav({
  label,
  path,
  active,
  links,
}: {
  label: string;
  path: string;
  active: string;
  links: readonly { section: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const title = `${label} dashboard`;
  const close = () => setOpen(false);
  const entries = (onClick?: () => void) =>
    links.map(({ section, label }) => (
      <Link
        key={section}
        href={section ? `${path}/${section}` : path}
        aria-current={section === active ? "page" : undefined}
        onClick={onClick}
      >
        {label}
      </Link>
    ));

  return (
    <>
      <nav className="dashboard-nav" aria-label={title}>
        {entries()}
      </nav>
      <div className="dashboard-compact-nav">
        <span className="account-role dashboard-workspace">{label}</span>
        <button
          className="icon-button dashboard-menu-toggle"
          ref={trigger}
          type="button"
          aria-label="Open dashboard menu"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(true)}
        >
          <Menu aria-hidden="true" />
        </button>
      </div>
      {open ? (
        <Dialog title={title} variant="menu" trigger={trigger} onClose={close}>
          <nav className="mobile-links" aria-label={title}>
            {entries(close)}
          </nav>
        </Dialog>
      ) : null}
    </>
  );
}
