import { notFound, redirect } from "next/navigation";

import { readSession } from "@/lib/auth-server";
import { dashboardHref, isRole } from "@/lib/identity";
import { accountHref } from "@/lib/return-path";

export default async function DashboardEntry() {
  const session = await readSession();
  if (!session) redirect(accountHref("login", "/dashboard"));
  if (!isRole(session.user.role)) notFound();
  redirect(dashboardHref(session.user.role));
}
