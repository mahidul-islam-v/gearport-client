import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { Brand } from "./brand";
import { AccountForm } from "./account-form";
import { ThemeToggle } from "./theme";
import { accountAvailability } from "@/lib/auth-server";
import { accountHref } from "@/lib/return-path";
import { marketplaceRequest } from "@/features/marketplace/api";
import {
  detailBackPath,
  type Data,
  type EquipmentSummary,
  type Page,
} from "@/features/marketplace/equipment";

async function EquipmentReturnLabel({ destination }: { destination: string }) {
  const [path, search] = destination.split("?", 2);
  const id = path.slice("/equipment/".length);
  const from = new URLSearchParams(search).get("from");
  const context = from ? detailBackPath(from, id).split("#")[0] : "";
  const results = context.startsWith("/equipment")
    ? [
        await marketplaceRequest<Page<EquipmentSummary>>(
          `/api/${context.slice(1)}`,
        ),
      ]
    : await Promise.all([
        marketplaceRequest<Data<EquipmentSummary[]>>("/api/equipment/featured"),
        marketplaceRequest<Data<EquipmentSummary[]>>("/api/equipment/recent"),
      ]);
  const item = results
    .flatMap((result) => (result.ok ? result.value.data : []))
    .find((item) => item.id === id);
  return item ? <strong>{item.name}</strong> : "the equipment details";
}

export function AccountShell({
  mode,
  returnTo,
  oauthError = false,
}: {
  mode: "login" | "register";
  returnTo: string;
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
              {returnTo.startsWith("/dashboard") ? (
                "your dashboard"
              ) : (
                <Suspense fallback="the equipment details">
                  <EquipmentReturnLabel destination={returnTo} />
                </Suspense>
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
                  ? "Sign-in is temporarily unavailable"
                  : "Registration is temporarily unavailable"}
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
