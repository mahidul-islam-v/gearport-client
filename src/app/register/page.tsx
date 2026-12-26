import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AccountShell } from "@/components/site/account-shell";
import { queryValue, type QueryParams } from "@/features/marketplace/equipment";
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
  return (
    <AccountShell
      mode="register"
      returnTo={returnTo}
      oauthError={queryValue(query.oauthError) === "1"}
    />
  );
}
