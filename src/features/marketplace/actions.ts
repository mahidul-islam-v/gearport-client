"use server";

import { revalidatePath } from "next/cache";

import { privateMarketplaceRequest } from "./api";
import { equipmentIdPattern, type Data } from "./equipment";
import type { MarketplaceResult } from "./response";
import type { Listing, ListingFields, ListingRole } from "./workspace";

function invalidRecord(): MarketplaceResult<never> {
  return {
    ok: false,
    error: {
      status: 404,
      code: "NOT_FOUND",
      message: "This listing is unavailable.",
      details: [],
    },
  };
}

function validListing(role: ListingRole, id: string) {
  return (
    (role === "owner" || role === "admin") &&
    typeof id === "string" &&
    equipmentIdPattern.test(id)
  );
}

export async function changeFavorite(id: string, save: boolean) {
  if (typeof id !== "string" || !equipmentIdPattern.test(id))
    return invalidRecord();
  const result = await privateMarketplaceRequest<
    Data<{ equipmentId: string; saved: boolean }> | undefined
  >(`/api/customer/favorites/${id}`, { method: save ? "POST" : "DELETE" });
  if (!result.ok) return result;
  revalidatePath("/dashboard/customer/favorites");
  revalidatePath(`/equipment/${id}`);
  return { ok: true, value: result.value?.data.saved ?? false } as const;
}

export async function readFavorite(id: string) {
  if (typeof id !== "string" || !equipmentIdPattern.test(id))
    return invalidRecord();
  const result = await privateMarketplaceRequest<Data<{ saved: boolean }>>(
    `/api/customer/favorites/${id}`,
  );
  return result.ok
    ? ({ ok: true, value: result.value.data.saved } as const)
    : result;
}

function refreshListings(id: string) {
  revalidatePath("/");
  revalidatePath("/equipment");
  revalidatePath(`/equipment/${id}`);
  revalidatePath("/dashboard/owner/equipment");
  revalidatePath("/dashboard/admin/equipment");
  for (const role of ["owner", "admin"] as const) {
    revalidatePath(`/dashboard/${role}/equipment/${id}`);
    revalidatePath(`/dashboard/${role}/equipment/${id}/edit`);
  }
  revalidatePath("/dashboard/customer/favorites");
}

export async function createEquipment(
  fields: ListingFields & { photoId: string },
) {
  const result = await privateMarketplaceRequest<Data<Listing>>(
    "/api/owner/equipment",
    { method: "POST", payload: fields },
  );
  if (result.ok) refreshListings(result.value.data.id);
  return result;
}

export async function editEquipment(
  role: ListingRole,
  id: string,
  fields: ListingFields & { revision: number; photoId?: string },
) {
  if (!validListing(role, id)) return invalidRecord();
  const result = await privateMarketplaceRequest<Data<Listing>>(
    `/api/${role}/equipment/${id}`,
    { method: "PATCH", payload: fields },
  );
  if (result.ok) refreshListings(id);
  return result;
}

export async function reviewEquipment(
  id: string,
  revision: number,
  decision: { status: "approved" } | { status: "rejected"; reason: string },
) {
  if (!validListing("admin", id)) return invalidRecord();
  const result = await privateMarketplaceRequest<Data<Listing>>(
    `/api/admin/equipment/${id}/moderation`,
    { method: "PATCH", payload: { ...decision, revision } },
  );
  if (result.ok) refreshListings(id);
  return result;
}

export async function removeEquipment(
  role: ListingRole,
  id: string,
  revision: number,
) {
  if (
    !validListing(role, id) ||
    !Number.isSafeInteger(revision) ||
    revision < 1
  )
    return invalidRecord();
  const result = await privateMarketplaceRequest<void>(
    `/api/${role}/equipment/${id}?revision=${revision}`,
    { method: "DELETE" },
  );
  if (result.ok) refreshListings(id);
  return result;
}
