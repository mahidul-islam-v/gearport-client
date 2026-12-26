import {
  bdt,
  queryString,
  queryValue,
  readPage,
  rentalUnits,
  type EquipmentImage,
  type QueryParams,
  type RentalType,
} from "@/features/marketplace/equipment";
import { inclusiveDays, parseDate } from "@/lib/dates";
import type { Role } from "@/lib/identity";

export const recordIdPattern = /^[a-f0-9]{24}$/;
export const bookingStatuses = ["confirmed", "completed", "cancelled"] as const;
export type BookingStatus = (typeof bookingStatuses)[number];

export type BookingDraft = {
  start: string;
  end: string;
  quantity: string;
  contactNumber: string;
  deliveryAddress: string;
  notes: string;
};

export type Selection = Pick<BookingDraft, "start" | "end"> & {
  equipmentId: string;
  quantity: number;
};

export type Price = {
  currency: "BDT";
  rentalType: RentalType;
  durationDays: number;
  billingPeriods: number;
  unitPriceMinor: number;
  totalMinor: number;
};

export type ReservationRequest = Selection &
  Pick<BookingDraft, "contactNumber" | "deliveryAddress" | "notes"> & {
    requestId: string;
    expected: Pick<Price, "rentalType" | "unitPriceMinor" | "totalMinor">;
  };

type EquipmentSnapshot = {
  id: string;
  name: string;
  city: string;
  area: string;
  image: EquipmentImage;
};

export type Quote = {
  equipment: EquipmentSnapshot;
  start: string;
  end: string;
  quantity: number;
  availableQuantity: number;
  price: Price;
};

export type Rental = Omit<Quote, "availableQuantity"> & {
  id: string;
  reference: string;
  customer: { name: string };
  owner: { name: string };
};

export type Checkout = Rental &
  Pick<BookingDraft, "contactNumber" | "deliveryAddress" | "notes"> & {
    status: "active" | "processing" | "expired" | "cancelled" | "converted";
    paymentStatus: "paid" | "pending" | "unpaid";
    expiresAt: string;
    checkoutUrl: string | null;
    booking: { id: string; status: BookingStatus } | null;
  };

export type Booking = Rental & {
  bookedAt: string;
  status: BookingStatus;
  paymentStatus: "paid" | null;
};

export type BookingDetail = Booking &
  Pick<BookingDraft, "contactNumber" | "deliveryAddress" | "notes"> & {
    allowedTransitions?: BookingStatus[];
  };

export type DraftErrors = Partial<Record<keyof BookingDraft, string>>;

export function selectionErrors(draft: BookingDraft, earliest: string) {
  const errors: DraftErrors = {};
  if (!parseDate(draft.start)) errors.start = "Choose a start date.";
  else if (draft.start < earliest)
    errors.start = "Choose today or a future date in Dhaka.";
  if (!parseDate(draft.end)) errors.end = "Choose an end date.";
  else if (!errors.start && draft.end < draft.start)
    errors.end = "Choose an end date on or after the start date.";
  else if (inclusiveDays(draft) > 366)
    errors.end = "Choose a rental of up to 366 days.";
  if (!/^\d{1,3}$/.test(draft.quantity) || Number(draft.quantity) < 1)
    errors.quantity = "Enter a whole number from 1 to 999.";
  return errors;
}

export function contactErrors(draft: BookingDraft) {
  const errors: DraftErrors = {};
  const phone = draft.contactNumber.trim();
  const digits = phone.replace(/\D/g, "").length;
  if (!phone) errors.contactNumber = "Enter your contact number.";
  else if (
    phone.length > 32 ||
    digits < 7 ||
    digits > 15 ||
    !/^\+?[0-9][0-9 ()-]*[0-9]$/.test(phone)
  )
    errors.contactNumber = "Enter a contact number with 7 to 15 digits.";
  if (!draft.deliveryAddress.trim())
    errors.deliveryAddress = "Enter your delivery address.";
  return errors;
}

export function priceLine(price: Price, quantity: number) {
  const unit = rentalUnits[price.rentalType];
  const periods = price.billingPeriods;
  return `${periods} ${unit}${periods === 1 ? "" : "s"} × ${quantity} ${quantity === 1 ? "unit" : "units"} × ${bdt(price.unitPriceMinor / 100)}/${unit}`;
}

export function stripeCheckoutUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.origin === "https://checkout.stripe.com" &&
      !url.username &&
      !url.password &&
      /^\/c\/pay\/cs_test_[A-Za-z0-9]+$/.test(url.pathname)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export function isClosed(checkout: Checkout) {
  return checkout.status === "cancelled" || checkout.status === "expired";
}

export const bookingSections = {
  customer: "rentals",
  owner: "rental-history",
  admin: "rentals",
} as const satisfies Record<Role, string>;

export type BookingQuery = ReturnType<typeof readBookingQuery>;

export function readBookingQuery(params: QueryParams) {
  const status = bookingStatuses.find(
    (item) => item === queryValue(params.status),
  );
  return {
    q: queryValue(params.q).slice(0, 120),
    status: status ?? "",
    sort: queryValue(params.sort) === "oldest" ? "oldest" : "newest",
    page: readPage(params.page),
  } as const;
}

export function bookingQueryString(query: BookingQuery) {
  return queryString({
    q: query.q,
    status: query.status,
    sort: query.sort === "oldest" ? "oldest" : "",
    page: query.page > 1 ? String(query.page) : "",
  });
}

export function bookingHref(role: Role, query?: BookingQuery, id?: string) {
  return `/dashboard/${role}/${bookingSections[role]}${id ? `/${id}` : ""}${query ? bookingQueryString(query) : ""}`;
}
