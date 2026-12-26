import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Brand } from "./brand";
import { ThemeToggle } from "./theme";
import { accountHref } from "@/lib/return-path";

export function AccountShell({
  mode,
  returnTo,
  equipment,
}: {
  mode: "login" | "register";
  returnTo: string;
  equipment?: string;
}) {
  const login = mode === "login";

  return (
    <div className="account-layout">
      <div className="account-photo fixed-dark">
        <Image
          src="/images/home/0.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
        />
        <div className="account-brand">
          <Brand />
          <ThemeToggle />
        </div>
        <div className="account-tagline" aria-hidden="true">
          <strong>
            Rent with <span>confidence.</span>
          </strong>
          <p>Gear from local owners across Bangladesh.</p>
        </div>
      </div>
      <main id="main-content" className="account-main" tabIndex={-1}>
        <div className="account-content">
          <h1>{login ? "Welcome back" : "Create an account"}</h1>
          {returnTo ? (
            <p>
              {login ? "Sign in" : "Register"} to continue to{" "}
              {equipment ? (
                <strong>{equipment}</strong>
              ) : (
                "the equipment details"
              )}
              .
            </p>
          ) : null}
          <div className="account-unavailable">
            <h2>
              {login ? "Sign-in is coming soon" : "Registration is coming soon"}
            </h2>
            <p>
              You can browse listings while GearPort accounts are being set up.
            </p>
          </div>
          <Link className="button button-primary" href="/equipment">
            <ArrowLeft aria-hidden="true" /> Browse equipment
          </Link>
          <p className="account-switch">
            {login ? "New to GearPort?" : "Already have an account?"}{" "}
            <Link href={accountHref(login ? "register" : "login", returnTo)}>
              {login ? "Register" : "Log in"}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
