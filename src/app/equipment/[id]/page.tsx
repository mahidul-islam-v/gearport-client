import { notFound, redirect } from "next/navigation";

import { equipmentPath } from "@/features/marketplace/equipment";
import { accountHref, readReturnPath } from "@/lib/return-path";

// Attach detail loading only after the authenticated route boundary is introduced.
export default async function PrivateEquipmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const path = readReturnPath(equipmentPath(id));
  if (!path) notFound();

  redirect(accountHref("login", path));
}
