import type { Metadata } from "next";

import { AccountShell } from "@/components/site/account-shell";
import { queryValue, type QueryParams } from "@/features/marketplace/equipment";
import { fixtureEquipmentName } from "@/features/marketplace/fixtures";
import { readReturnPath } from "@/lib/return-path";

export const metadata: Metadata = { title: "Register" };

export default async function Register({
  searchParams,
}: {
  searchParams: Promise<QueryParams>;
}) {
  const returnTo = readReturnPath(queryValue((await searchParams).returnTo));
  const equipment = returnTo
    ? fixtureEquipmentName(returnTo.split("/").at(-1) ?? "")
    : undefined;
  return (
    <AccountShell mode="register" returnTo={returnTo} equipment={equipment} />
  );
}
