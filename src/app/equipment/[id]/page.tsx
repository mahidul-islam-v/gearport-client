import { notFound, redirect } from "next/navigation";
import Link from "next/link";

import { EquipmentDetail } from "@/components/marketplace/equipment-detail";
import { RetryListings } from "@/components/marketplace/retry-listings";
import { AccountNotice } from "@/components/site/account-notice";
import { PublicShell } from "@/components/site/site-chrome";
import { privateMarketplaceRequest } from "@/features/marketplace/api";
import {
  detailBackPath,
  equipmentIdPattern,
  equipmentPath,
  queryString,
  queryValue,
  readRentalQuery,
  type Data,
  type EquipmentDetail as EquipmentDetailData,
  type QueryParams,
} from "@/features/marketplace/equipment";
import { readSession } from "@/lib/auth-server";
import { businessToday } from "@/lib/dates";
import { accountHref } from "@/lib/return-path";

export default async function PrivateEquipmentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<QueryParams>;
}) {
  const [{ id }, query, session] = await Promise.all([
    params,
    searchParams,
    readSession(),
  ]);
  if (!equipmentIdPattern.test(id)) notFound();
  const rental = readRentalQuery(query);
  const source = queryValue(query.from);
  const catalogPath = detailBackPath(source, id);
  const from = source ? catalogPath.split("#")[0] : undefined;
  const path = equipmentPath(id, rental, from);

  if (!session) redirect(accountHref("login", path));
  const customer = session.user.role === "customer";
  const querySuffix = queryString({
    start: rental.dates.start,
    end: rental.dates.end,
    quantity: rental.quantity,
  });
  const [detail, favorite] = await Promise.all([
    privateMarketplaceRequest<Data<EquipmentDetailData>>(
      `/api/equipment/${id}${querySuffix}`,
    ),
    customer
      ? privateMarketplaceRequest<Data<{ saved: boolean }>>(
          `/api/customer/favorites/${id}`,
        )
      : null,
  ]);
  if (!detail.ok) {
    if (detail.error.status === 404) notFound();
    return (
      <PublicShell page="equipment">
        <AccountNotice />
        <section className="wrap recovery">
          <h1>
            {detail.error.status === 403
              ? "Access restricted"
              : "We couldn’t load this equipment"}
          </h1>
          <p>
            {detail.error.status === 403
              ? detail.error.message
              : "Try loading the listing again."}
          </p>
          <div className="recovery-actions">
            <RetryListings />
            <Link className="button button-secondary" href={catalogPath}>
              Back to equipment
            </Link>
          </div>
        </section>
      </PublicShell>
    );
  }

  return (
    <PublicShell page="equipment">
      <AccountNotice />
      <EquipmentDetail
        key={id}
        item={detail.value.data}
        earliest={businessToday()}
        customer={customer}
        rental={rental}
        from={from}
        catalogPath={catalogPath}
        favorite={
          favorite?.ok
            ? { ok: true, value: favorite.value.data.saved }
            : favorite
        }
      />
    </PublicShell>
  );
}
