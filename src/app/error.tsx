"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useTransition } from "react";

import { PublicShell } from "@/components/site/site-chrome";

export default function RouteError({ retry }: { retry: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <PublicShell>
      <section className="wrap recovery" aria-labelledby="route-error-heading">
        <CircleAlert aria-hidden="true" />
        <h1 id="route-error-heading" ref={heading} tabIndex={-1}>
          We couldn’t load this page
        </h1>
        <p>Try loading the page again or return to the homepage.</p>
        <div className="recovery-actions">
          <button
            type="button"
            className="button button-primary"
            disabled={pending}
            onClick={() => startTransition(retry)}
          >
            {pending ? "Trying again…" : "Try again"}
          </button>
          <Link href="/" className="button button-secondary">
            Go home
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
