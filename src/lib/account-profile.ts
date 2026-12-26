import "server-only";

import { accountProfile } from "@/features/dashboard/profile";
import { privateMarketplaceRequest } from "@/features/marketplace/api";
import { serviceError } from "@/features/marketplace/response";

export async function readAccountProfile(id: string) {
  const result = await privateMarketplaceRequest<{ data: unknown }>("/api/me");
  if (!result.ok) return result;
  const profile = accountProfile.safeParse(result.value?.data);
  return profile.success && profile.data.id === id
    ? { ok: true as const, value: profile.data }
    : serviceError("Your profile is temporarily unavailable.");
}
