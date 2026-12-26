import type {
  EquipmentImage,
  EquipmentSummary,
} from "@/features/marketplace/equipment";
import type { ListingStatus } from "@/features/marketplace/workspace";
import type { Booking } from "@/features/transactions/booking";

export type CustomerOverview = {
  upcomingRentals: number;
  completedRentals: number;
  favorites: number;
  upcomingRental: Booking | null;
  recentFavorites: (EquipmentSummary & { savedAt: string })[];
};

export type OwnerOverview = {
  listedEquipment: number;
  listingStatuses: Record<ListingStatus, number>;
  completedRentals: number;
  totalEarningsMinor: number;
  currentMonthEarningsMinor: number;
  monthlyEarnings: { month: string; amountMinor: number }[];
  nextRental: Booking | null;
  currency: "BDT";
};

export type AdminOverview = {
  totalUsers: number;
  totalEquipment: number;
  totalBookings: number;
  pendingApprovals: number;
  rentalActivity: Record<
    "confirmed" | "inProgress" | "completed" | "cancelled",
    number
  >;
  totalRevenueMinor: number;
  monthlyBookings: { month: string; count: number }[];
  nextPendingListing: {
    id: string;
    name: string;
    owner: string;
    image: EquipmentImage;
  } | null;
  currency: "BDT";
};

const integer = new Intl.NumberFormat("en-GB");
const shortMonth = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  timeZone: "UTC",
});
const longMonth = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  timeZone: "UTC",
});
const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function countLabel(value: number) {
  return integer.format(value);
}

export function monthLabel(month: string, format: "short" | "long" | "year") {
  const formatter =
    format === "year" ? monthYear : format === "long" ? longMonth : shortMonth;
  return formatter.format(new Date(`${month}-01T00:00:00Z`));
}
