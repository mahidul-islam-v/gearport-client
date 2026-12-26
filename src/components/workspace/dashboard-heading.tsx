"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function DashboardHeading({
  bookingPage,
  children,
}: {
  bookingPage?: string;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (bookingPage && window.location.hash === "#dashboard-heading") {
      heading.current?.focus();
    }
  }, [bookingPage]);

  return (
    <h1 id="dashboard-heading" ref={heading} tabIndex={-1}>
      {children}
    </h1>
  );
}
