import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { RetryListings } from "@/components/marketplace/retry-listings";
import { AccountNotice } from "@/components/site/account-notice";
import { PublicShell } from "@/components/site/site-chrome";
import { CheckoutScreen } from "@/components/transactions/checkout-screen";
import { privateMarketplaceRequest } from "@/features/marketplace/api";
import {
  queryValue,
  type Data,
  type QueryParams,
} from "@/features/marketplace/equipment";
import {
  isClosed,
  recordIdPattern,
  type Checkout,
} from "@/features/transactions/booking";
import { readSession } from "@/lib/auth-server";
import { accountHref } from "@/lib/return-path";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; view?: string[] }>;
  searchParams: Promise<QueryParams>;
}) {
  const [{ id, view = [] }, query, session] = await Promise.all([
    params,
    searchParams,
    readSession(),
  ]);
  if (
    !recordIdPattern.test(id) ||
    (view.length && (view.length !== 1 || view[0] !== "status"))
  )
    notFound();
  const statusPage = view.length === 1;
  const hint = queryValue(query.return);
  const returned =
    statusPage && (hint === "success" || hint === "cancelled")
      ? hint
      : undefined;
  const path = `/checkout/${id}${statusPage ? "/status" : ""}`;
  if (!session)
    redirect(
      accountHref("login", path + (returned ? `?return=${returned}` : "")),
    );
  const customer = session.user.role === "customer";
  const checkout = customer
    ? await privateMarketplaceRequest<Data<Checkout>>(
        `/api/customer/checkout/${id}`,
      )
    : null;

  if (checkout?.ok) {
    const initial = checkout.value.data;
    if (!statusPage && (isClosed(initial) || initial.status === "converted"))
      redirect(`${path}/status`);
    return (
      <PublicShell page="equipment">
        <AccountNotice />
        <CheckoutScreen
          key={path + (returned ?? "")}
          initial={initial}
          statusPage={statusPage}
          returned={returned}
        />
      </PublicShell>
    );
  }

  const restricted = !customer || checkout?.error.status === 403;
  const missing = checkout?.error.status === 404;
  return (
    <PublicShell page="equipment">
      <AccountNotice />
      <section className="wrap recovery">
        <h1>
          {restricted
            ? "Access restricted"
            : missing
              ? "Checkout unavailable"
              : "We couldn’t load checkout"}
        </h1>
        <p>
          {restricted
            ? "Checkout is available to Customer accounts."
            : missing
              ? "This checkout couldn’t be found for your account."
              : "Try loading this checkout again."}
        </p>
        <div className="recovery-actions">
          {!restricted && !missing && <RetryListings />}
          <Link className="button button-secondary" href="/equipment">
            Back to equipment
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
