import { Compass } from "lucide-react";
import Link from "next/link";

import { PublicShell } from "@/components/site/site-chrome";

export default function NotFound() {
  return (
    <PublicShell>
      <section className="wrap recovery">
        <Compass aria-hidden="true" />
        <h1>This page wandered off</h1>
        <p>The page may have moved, or the equipment is no longer listed.</p>
        <div className="recovery-actions">
          <Link className="button button-primary" href="/equipment">
            Browse equipment
          </Link>
          <Link className="button button-secondary" href="/">
            Go home
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
