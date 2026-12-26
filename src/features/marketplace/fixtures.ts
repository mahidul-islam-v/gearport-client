import {
  categoryName,
  locationLabel,
  type CatalogSource,
  type Category,
  type EquipmentDetail,
  type EquipmentSummary,
  type RentalType,
} from "./equipment";
import { dateKey, parseDate, shiftDate } from "@/lib/dates";

type FixtureListing = EquipmentSummary & {
  homePhoto: string;
  bookings?: readonly { start: string; end: string }[];
};

function listing(
  id: string,
  name: string,
  category: Category,
  area: string,
  city: string,
  dailyRate: number,
  homeImage: number,
  options: {
    rentalType?: RentalType;
    available?: boolean;
    boardImage?: number;
  } = {},
): FixtureListing {
  const homePhoto = `/images/home/${homeImage}.jpg`;
  const src =
    options.boardImage === undefined
      ? homePhoto
      : `/images/equipment/catalog-${options.boardImage}.jpg`;
  return {
    id,
    name,
    category,
    area,
    city,
    dailyRate,
    image: { src, alt: name },
    homePhoto,
    available: options.available ?? true,
    rentalType: options.rentalType ?? "daily",
  };
}

// Approved design examples. This data source will be replaced by the marketplace API.
const entries: readonly FixtureListing[] = [
  {
    ...listing(
      "gp-007",
      "Sony A7 III + 28–70mm",
      "photography",
      "Dhanmondi",
      "Dhaka",
      2000,
      9,
      { boardImage: 0 },
    ),
    bookings: [{ start: "2027-01-16", end: "2027-01-18" }],
  },
  listing(
    "gp-008",
    "Cordless drill kit",
    "construction",
    "Uttara",
    "Dhaka",
    550,
    10,
    { boardImage: 1 },
  ),
  listing(
    "gp-009",
    "4-person camping tent",
    "camping-outdoors",
    "Zindabazar",
    "Sylhet",
    800,
    11,
    { boardImage: 2 },
  ),
  listing(
    "gp-010",
    "Portable PA speaker",
    "events",
    "Banani",
    "Dhaka",
    700,
    12,
    { boardImage: 3 },
  ),
  listing(
    "gp-011",
    "Mini camera drone",
    "electronics",
    "Khulshi",
    "Chattogram",
    1600,
    13,
    { boardImage: 4 },
  ),
  listing("gp-012", "VR headset", "gaming-vr", "Mirpur", "Dhaka", 950, 14, {
    boardImage: 5,
  }),
  listing(
    "gp-013",
    "Camera tripod",
    "photography",
    "Dhanmondi",
    "Dhaka",
    250,
    15,
    { rentalType: "weekly" },
  ),
  listing("gp-014", "HD projector", "electronics", "Banani", "Dhaka", 900, 16, {
    rentalType: "monthly",
    available: false,
  }),
];

export const featuredEquipment = entries
  .slice(0, 6)
  .map(({ homePhoto, ...item }) => ({
    ...item,
    image: { ...item.image, src: homePhoto },
  }));
export const recentEquipment = entries.slice(6, 8);

export const fixtureCatalog: CatalogSource = {
  async list(query) {
    const terms = query.q
      .toLocaleLowerCase("en-GB")
      .split(/\s+/)
      .filter(Boolean);
    const area = query.location.toLocaleLowerCase("en-GB");
    const matches = entries.flatMap((item) => {
      const { bookings, ...summary } = item;
      const searchText =
        `${item.name} ${categoryName(item.category)}`.toLocaleLowerCase(
          "en-GB",
        );
      const available =
        item.available &&
        !bookings?.some(
          ({ start, end }) =>
            Boolean(query.dates.start) &&
            start <= query.dates.end &&
            end >= query.dates.start,
        );

      if (
        !terms.every((term) => searchText.includes(term)) ||
        !locationLabel(item).toLocaleLowerCase("en-GB").includes(area) ||
        (query.category && item.category !== query.category) ||
        (query.rentalType && item.rentalType !== query.rentalType) ||
        (query.min && item.dailyRate < Number(query.min)) ||
        (query.max && item.dailyRate > Number(query.max)) ||
        ((query.available || query.dates.start) && !available)
      )
        return [];

      return [{ ...summary, available }];
    });

    if (query.sort !== "newest") {
      const direction = query.sort === "price-asc" ? 1 : -1;
      matches.sort((a, b) => direction * (a.dailyRate - b.dailyRate));
    }
    const pageSize = 6;
    const page = Math.min(
      query.page,
      Math.max(1, Math.ceil(matches.length / pageSize)),
    );

    return {
      items: matches.slice((page - 1) * pageSize, page * pageSize),
      total: matches.length,
      page,
      pageSize,
      source: "fixture",
    };
  },
};

export function fixtureEquipmentName(id: string) {
  return entries.find((item) => item.id === id)?.name;
}

export function fixtureEquipmentDetail(id: string) {
  const entry = entries.find((item) => item.id === id);
  if (!entry) return null;

  const { bookings, homePhoto, ...summary } = entry;
  const sony = id === "gp-007";
  const photo = sony
    ? {
        src: "/images/equipment/detail-0.jpg",
        alt: "Sony A7 III camera with lens from the front",
      }
    : summary.image;
  const item: EquipmentDetail = {
    ...summary,
    name: sony ? "Sony A7 III + 28–70mm lens" : summary.name,
    image: photo,
    gallery:
      photo.src === homePhoto
        ? [photo]
        : [
            photo,
            { src: homePhoto, alt: `${summary.name} from another angle` },
          ],
    units: sony ? 2 : Number(summary.available),
    owner: sony ? "Farhan Ahmed" : "Local equipment owner",
    included: sony
      ? "A full-frame mirrorless camera with a 28–70mm zoom lens, two batteries, a charger and a padded carry bag."
      : summary.name,
    condition: sony
      ? "Excellent / Light wear on the strap. Glass is clear."
      : "Confirm the item’s condition with the owner before renting.",
    terms: sony
      ? "Keep the camera dry. Return the full kit in its case by the agreed time on the last rental day."
      : "Check the rental dates and return arrangements with the owner.",
  };
  const unavailableDates = bookings?.flatMap(({ start, end }) => {
    const days: string[] = [];
    for (
      let day = parseDate(start);
      day && dateKey(day) <= end;
      day = shiftDate(day, 1)
    )
      days.push(dateKey(day));
    return days;
  });
  return { item, unavailableDates };
}
