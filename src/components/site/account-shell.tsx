import Image from "next/image";
import Link from "next/link";

import { Brand } from "./brand";
import { AccountForm } from "./account-form";
import { ThemeToggle } from "./theme";
import { accountAvailability } from "@/lib/auth-server";
import { accountHref } from "@/lib/return-path";

export function AccountShell({
  mode,
  returnTo,
  equipment,
  oauthError = false,
}: {
  mode: "login" | "register";
  returnTo: string;
  equipment?: string;
  oauthError?: boolean;
}) {
  const login = mode === "login";
  const availability = accountAvailability();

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
              ) : returnTo.startsWith("/dashboard") ? (
                "your dashboard"
              ) : (
                "the equipment details"
              )}
              .
            </p>
          ) : !login ? (
            <p>Save favorites and book equipment near you.</p>
          ) : null}
          {!availability.enabled ? (
            <div className="account-unavailable" role="status">
              <h2>
                {login
                  ? "Sign-in is coming soon"
                  : "Registration is coming soon"}
              </h2>
              <p>
                <Link href="/equipment">Browse equipment</Link>
              </p>
            </div>
          ) : null}
          {availability.enabled ? (
            <AccountForm
              mode={mode}
              returnTo={returnTo}
              oauthError={oauthError}
              google={availability.google}
            />
          ) : null}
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
