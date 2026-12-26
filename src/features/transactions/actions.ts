"use server";

import { revalidatePath } from "next/cache";

import { privateMarketplaceRequest } from "@/features/marketplace/api";
import {
  equipmentIdPattern,
  type Data,
} from "@/features/marketplace/equipment";
import type { MarketplaceResult } from "@/features/marketplace/response";
import { readSession } from "@/lib/auth-server";
import type { Role } from "@/lib/identity";
import {
  bookingHref,
  recordIdPattern,
  type BookingDetail,
  type Checkout,
  type Quote,
  type ReservationRequest,
  type Selection,
} from "./booking";

async function requireRole(
  role: Role,
): Promise<MarketplaceResult<never> | null> {
  const session = await readSession();
  if (session?.user.role === role) return null;
  return {
    ok: false,
    error: {
      status: session ? 403 : 401,
      code: session ? "ACCESS_RESTRICTED" : "UNAUTHENTICATED",
      message: session
        ? "This action is unavailable for your account role."
        : "Log in to continue.",
      details: [],
    },
  };
}

function invalidRecord(): MarketplaceResult<never> {
  return {
    ok: false,
    error: {
      status: 404,
      code: "NOT_FOUND",
      message: "This rental is unavailable.",
      details: [],
    },
  };
}

export async function quoteCheckout(input: Selection) {
  if (!equipmentIdPattern.test(input?.equipmentId)) return invalidRecord();
  return (
    (await requireRole("customer")) ??
    privateMarketplaceRequest<Data<Quote>>("/api/customer/checkout/quote", {
      method: "POST",
      payload: input,
    })
  );
}

export async function reserveCheckout(input: ReservationRequest) {
  if (!equipmentIdPattern.test(input?.equipmentId)) return invalidRecord();
  return (
    (await requireRole("customer")) ??
    privateMarketplaceRequest<Data<Checkout>>("/api/customer/checkout", {
      method: "POST",
      payload: input,
    })
  );
}

export async function submitPaymentAction(
  id: string,
  action: "open" | "check" | "cancel",
) {
  if (!recordIdPattern.test(id)) return invalidRecord();
  if (action !== "open" && action !== "check" && action !== "cancel")
    return invalidRecord();
  return (
    (await requireRole("customer")) ??
    privateMarketplaceRequest<Data<Checkout>>(
      `/api/customer/checkout/${id}/${action === "open" ? "session" : "reconcile"}`,
      {
        method: "POST",
        payload:
          action === "open" ? undefined : { cancel: action === "cancel" },
      },
    )
  );
}

export async function cancelBooking(id: string) {
  if (!recordIdPattern.test(id)) return invalidRecord();
  const denied = await requireRole("admin");
  if (denied) return denied;
  const result = await privateMarketplaceRequest<Data<BookingDetail>>(
    `/api/admin/bookings/${id}`,
    { method: "PATCH", payload: { status: "cancelled" } },
  );
  if (result.ok) {
    for (const role of ["customer", "owner", "admin"] as const) {
      revalidatePath(bookingHref(role));
      revalidatePath(bookingHref(role, undefined, id));
    }
    revalidatePath("/equipment");
    revalidatePath(`/equipment/${result.value.data.equipment.id}`);
  }
  return result;
}
