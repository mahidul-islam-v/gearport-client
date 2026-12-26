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
  available: boolean;
  dates: DateRange;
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
};

export type CatalogResult = {
  items: readonly EquipmentSummary[];
  total: number;
  page: number;
  pageSize: number;
  source: "fixture" | "live";
};

export interface CatalogSource {
  list(query: CatalogQuery): Promise<CatalogResult>;
}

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
  return /^\d{1,7}$/.test(raw) ? String(Number(raw)) : "";
}

export function readCatalogQuery(params: QueryParams): CatalogQuery {
  const category = categories.find(
    ({ key }) => key === queryValue(params.category),
  );
  const rentalType = rentalTypes.find(
    (rental) => rental === queryValue(params.rentalType),
  );
  const sort = queryValue(params.sort);
  const page = Number(queryValue(params.page));
  const min = priceParam(params.min);
  const max = priceParam(params.max);
  const dates = {
    start: queryValue(params.start),
    end: queryValue(params.end),
  };

  return {
    q: queryValue(params.q).slice(0, 120),
    location: queryValue(params.location).slice(0, 100),
    category: category?.key ?? "",
    rentalType: rentalType ?? "",
    min,
    max: min && max && Number(min) > Number(max) ? "" : max,
    available: queryValue(params.available) === "1",
    dates: inclusiveDays(dates) ? dates : { start: "", end: "" },
    sort: sort === "price-asc" || sort === "price-desc" ? sort : "newest",
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
  };
}

export function catalogHref(query: Partial<CatalogQuery> = {}) {
  const params = new URLSearchParams();
  const values = {
    q: query.q,
    location: query.location,
    category: query.category,
    rentalType: query.rentalType,
    min: query.min,
    max: query.max,
    available: query.available ? "1" : "",
    start: query.dates?.start,
    end: query.dates?.end,
    sort: query.sort === "newest" ? "" : query.sort,
    page: query.page && query.page > 1 ? String(query.page) : "",
  };

  for (const [key, value] of Object.entries(values)) {
    if (value) params.set(key, value);
  }
  return params.size ? `/equipment?${params}` : "/equipment";
}

export function equipmentPath(id: string) {
  return `/equipment/${encodeURIComponent(id)}`;
}
