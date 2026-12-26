import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountShell } from "@/components/site/account-shell";
import { queryValue, type QueryParams } from "@/features/marketplace/equipment";
import { fixtureEquipmentName } from "@/features/marketplace/fixtures";
import { readSession } from "@/lib/auth-server";
import { readReturnPath } from "@/lib/return-path";

export const metadata: Metadata = { title: "Register" };

export default async function Register({
  searchParams,
}: {
  searchParams: Promise<QueryParams>;
}) {
  const [query, session] = await Promise.all([searchParams, readSession()]);
  const returnTo = readReturnPath(queryValue(query.returnTo));
  if (session) redirect(returnTo || "/dashboard");
  const equipment = returnTo.startsWith("/equipment/")
    ? fixtureEquipmentName(returnTo.split("/").at(-1) ?? "")
    : undefined;
  return (
    <AccountShell
      mode="register"
      returnTo={returnTo}
      equipment={equipment}
      oauthError={queryValue(query.oauthError) === "1"}
    />
  );
}
