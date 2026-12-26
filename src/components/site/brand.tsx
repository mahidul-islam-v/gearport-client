import { Aperture } from "lucide-react";
import Link from "next/link";

export function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="GearPort home"
      className={footer ? "footer-wordmark" : "wordmark"}
    >
      {footer ? null : <Aperture aria-hidden="true" />}
      GearPort
    </Link>
  );
}
