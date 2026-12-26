import {
  queryString,
  queryValue,
  readPage,
  type Category,
  type EquipmentImage,
  type QueryParams,
  type RentalType,
} from "./equipment";

export const listingStatuses = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
} as const;
export type ListingStatus = keyof typeof listingStatuses;
export type ListingRole = "owner" | "admin";
export type ListingFields = {
  name: string;
  category: Category;
  area: string;
  city: string;
  description: string;
  terms: string;
  brand: string;
  model: string;
  condition: string;
  units: number;
  price: number;
  rentalType: RentalType;
};

export type Listing = ListingFields & {
  id: string;
  owner: string;
  image: EquipmentImage;
  dailyRate: number;
  status: ListingStatus;
  revision: number;
  moderation: { reviewedAt: string; reason: string | null } | null;
};

export type ListingPhoto = { photoId: string; src: string; expiresAt: string };
export type ListingQuery = {
  q: string;
  status: ListingStatus | "";
  page: number;
};

export function readListingQuery(params: QueryParams): ListingQuery {
  const status = queryValue(params.status);
  return {
    q: queryValue(params.q).slice(0, 120),
    status:
      status === "pending" || status === "approved" || status === "rejected"
        ? status
        : "",
    page: readPage(params.page),
  };
}

export function listingQueryString(query: ListingQuery) {
  return queryString({
    q: query.q,
    status: query.status,
    page: query.page > 1 ? String(query.page) : "",
  });
}

export function listingHref(
  role: ListingRole,
  query: ListingQuery,
  id?: string,
  edit = false,
) {
  const subpath = id ? `/${id}${edit ? "/edit" : ""}` : "";
  return `/dashboard/${role}/equipment${subpath}${listingQueryString(query)}`;
}

export const maxPhotoSize = 5 * 1024 * 1024;
export const photoTypes = ["image/jpeg", "image/png", "image/webp"];
