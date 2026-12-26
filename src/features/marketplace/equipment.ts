import { inclusiveDays, type DateRange } from "@/lib/dates";

export const categories = [
  { key: "photography", name: "Photography", image: 1 },
  { key: "construction", name: "Construction", image: 2 },
  { key: "camping-outdoors", name: "Camping & outdoors", image: 3 },
  { key: "transport", name: "Transport", image: 4 },
  { key: "agriculture", name: "Agriculture", image: 5 },
  { key: "gaming-vr", name: "Gaming & VR", image: 6 },
  { key: "events", name: "Events", image: 7 },
  { key: "electronics", name: "Electronics", image: 8 },
] as const;

export type Category = (typeof categories)[number]["key"];
export const rentalTypes = ["daily", "weekly", "monthly"] as const;
export type RentalType = (typeof rentalTypes)[number];
export const sortOrders = {
  newest: "Newest first",
  "price-asc": "Price low to high",
  "price-desc": "Price high to low",
} as const;

export type CatalogQuery = {
  q: string;
  location: string;
  category: Category | "";
  rentalType: RentalType | "";
  min: string;
  max: string;
  available: "" | "0" | "1";
  dates: DateRange;
  quantity: string;
  sort: keyof typeof sortOrders;
  page: number;
};

export type EquipmentImage = { src: string; alt: string };
export type EquipmentSummary = {
  id: string;
  name: string;
  category: Category;
  area: string;
  city: string;
  image: EquipmentImage;
  price: number;
  currency: "BDT";
  dailyRate: number;
  rentalType: RentalType;
  available: boolean;
};

export type EquipmentDetail = EquipmentSummary & {
  gallery: readonly EquipmentImage[];
  included: string;
  condition: string;
  owner: string;
  terms: string;
  units: number;
  availableQuantity: number;
  brand: string;
  model: string;
  description: string;
};

export type Pagination = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};

export type Page<T> = { data: T[]; pagination: Pagination };
export type Data<T> = { data: T };
export const rentalUnits = { daily: "day", weekly: "week", monthly: "month" };
export const equipmentIdPattern = /^(?:[a-f0-9]{24}|gp-[a-z0-9]{1,20})$/;

export function categoryName(key: Category) {
  return categories.find((category) => category.key === key)?.name ?? key;
}

const amount = new Intl.NumberFormat("en-GB");
export function bdt(value: number) {
  return `BDT ${amount.format(value)}`;
}

export function locationLabel(item: EquipmentSummary) {
  return `${item.area}, ${item.city}`;
}

type ParamValue = string | string[] | undefined;
export type QueryParams = Record<string, ParamValue>;

export function queryValue(value: ParamValue) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function priceParam(value: ParamValue) {
  const raw = queryValue(value);
  return /^\d{1,7}(?:\.\d{1,2})?$/.test(raw) ? String(Number(raw)) : "";
}

export function readPage(value: ParamValue) {
  const raw = queryValue(value);
  const page = Number(raw);
  return /^\d{1,8}$/.test(raw) && page >= 1 && page <= 100_000 ? page : 1;
}

export function readRentalQuery(params: QueryParams) {
  const dates = {
    start: queryValue(params.start),
    end: queryValue(params.end),
  };
  const days = inclusiveDays(dates);
  const quantity = Number(queryValue(params.quantity));

  return {
    dates: days > 0 && days <= 366 ? dates : { start: "", end: "" },
    quantity:
      Number.isInteger(quantity) && quantity >= 1 && quantity <= 999
        ? String(quantity)
        : "",
  };
}

export function readCatalogQuery(params: QueryParams): CatalogQuery {
  const category = categories.find(
    ({ key }) => key === queryValue(params.category),
  );
  const rentalType = rentalTypes.find(
    (rental) => rental === queryValue(params.rentalType),
  );
  const sort = queryValue(params.sort);
  const min = priceParam(params.min);
  const max = priceParam(params.max);
  const available = queryValue(params.available);

  return {
    q: queryValue(params.q).slice(0, 120),
    location: queryValue(params.location).slice(0, 100),
    category: category?.key ?? "",
    rentalType: rentalType ?? "",
    min,
    max: min && max && Number(min) > Number(max) ? "" : max,
    available: available === "1" || available === "0" ? available : "",
    ...readRentalQuery(params),
    sort: sort === "price-asc" || sort === "price-desc" ? sort : "newest",
    page: readPage(params.page),
  };
}

export function queryString(values: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }
  return params.size ? `?${params}` : "";
}

export function catalogHref(
  query: Partial<CatalogQuery> = {},
): `/equipment${string}` {
  return `/equipment${queryString({
    q: query.q,
    location: query.location,
    category: query.category,
    rentalType: query.rentalType,
    min: query.min,
    max: query.max,
    available: query.available,
    start: query.dates?.start,
    end: query.dates?.end,
    quantity: query.quantity,
    sort: query.sort === "newest" ? "" : query.sort,
    page: query.page && query.page > 1 ? String(query.page) : "",
  })}`;
}

export function equipmentPath(
  id: string,
  rental?: { dates: DateRange; quantity: string },
  from?: string,
) {
  return `/equipment/${encodeURIComponent(id)}${queryString({
    start: rental?.dates.start,
    end: rental?.dates.end,
    quantity: rental?.quantity,
    from,
  })}`;
}

export function detailBackPath(value: string, id: string) {
  if (
    value === "/dashboard/customer/favorites" ||
    value.startsWith("/dashboard/customer/favorites?")
  ) {
    const query = new URLSearchParams(value.split("?")[1]);
    const page = readPage(query.get("page") ?? undefined);
    return `/dashboard/customer/favorites${queryString({ page: page > 1 ? String(page) : "" })}#record-${id}`;
  }
  if (value !== "/equipment" && !value.startsWith("/equipment?"))
    return "/equipment";
  const query = new URLSearchParams(value.split("?")[1]);
  return `${catalogHref(readCatalogQuery(Object.fromEntries(query)))}#gear-${id}`;
}
