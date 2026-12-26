import { notFound, redirect } from "next/navigation";

import { EquipmentDetail } from "@/components/marketplace/equipment-detail";
import { AccountNotice } from "@/components/site/account-notice";
import { PublicShell } from "@/components/site/site-chrome";
import { equipmentPath } from "@/features/marketplace/equipment";
import { fixtureEquipmentDetail } from "@/features/marketplace/fixtures";
import { readSession } from "@/lib/auth-server";
import { businessToday } from "@/lib/dates";
import { accountHref, readReturnPath } from "@/lib/return-path";

export default async function PrivateEquipmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, readSession()]);
  const path = readReturnPath(equipmentPath(id));
  if (!path) notFound();

  if (!session) redirect(accountHref("login", path));
  const detail = fixtureEquipmentDetail(id);
  if (!detail) notFound();

  return (
    <PublicShell page="equipment">
      <AccountNotice />
      <EquipmentDetail
        {...detail}
        earliest={businessToday()}
        customer={session.user.role === "customer"}
      />
    </PublicShell>
  );
}
