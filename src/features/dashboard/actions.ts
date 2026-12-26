"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { privateMarketplaceRequest } from "@/features/marketplace/api";
import type { Data } from "@/features/marketplace/equipment";
import type { MarketplaceResult } from "@/features/marketplace/response";
import { recordIdPattern } from "@/features/transactions/booking";
import { roles } from "@/lib/identity";
import type { RoleChange } from "./users";

const changeInput = z.strictObject({
  id: z.string().regex(recordIdPattern),
  role: z.enum(roles),
  expectedRoleVersion: z.int().nonnegative(),
});

export async function changeUserRole(
  input: unknown,
): Promise<MarketplaceResult<Data<RoleChange>>> {
  const parsed = changeInput.safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      error: {
        code: "INVALID_REQUEST",
        status: 400,
        message: "Choose a valid user and role.",
        details: [],
      },
    };

  const { id, role, expectedRoleVersion } = parsed.data;
  const result = await privateMarketplaceRequest<Data<RoleChange>>(
    `/api/admin/users/${id}/role`,
    { method: "PATCH", payload: { role, expectedRoleVersion } },
  );
  if (result.ok && result.value.data.changed)
    revalidatePath("/dashboard", "layout");
  return result;
}
