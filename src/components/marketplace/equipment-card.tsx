import { ArrowUpRight, Heart, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { accountHref } from "@/lib/return-path";
import {
  bdt,
  categoryName,
  equipmentPath,
  locationLabel,
  rentalUnits,
  type EquipmentSummary,
} from "@/features/marketplace/equipment";
import type { Role } from "@/lib/identity";

export const cardsImageSizes =
  "(min-width: 1440px) 416px, (min-width: 1280px) 30vw, (min-width: 768px) 47vw, 92vw";

export function Availability({ available }: { available: boolean }) {
  return (
    <span
      className={
        available ? "availability available" : "availability unavailable"
      }
    >
      <span aria-hidden="true" />
      {available ? "Available" : "Unavailable"}
    </span>
  );
}

export function EquipmentCard({
  item,
  variant = "catalog",
  destination = equipmentPath(item.id),
  account = "guest",
}: {
  item: EquipmentSummary;
  variant?: "home" | "catalog";
  destination?: string;
  account?: Role | "guest";
}) {
  const home = variant === "home";

  return (
    <article
      id={home ? undefined : `gear-${item.id}`}
      className={`gear-card gear-card-${variant}`}
    >
      <div className="gear-card-photo">
        <Image
          src={item.image.src}
          alt={item.image.alt}
          fill
          sizes={cardsImageSizes}
        />
        <Availability available={item.available} />
        {!home && (account === "guest" || account === "customer") ? (
          <Link
            className="icon-button photo-action"
            href={
              account === "guest"
                ? accountHref("login", destination)
                : `${destination}#equipment-favorite`
            }
            aria-label={
              account === "guest"
                ? `Log in to save ${item.name} to favorites`
                : `Manage ${item.name} in favorites`
            }
            prefetch={false}
          >
            <Heart aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      <p className="gear-card-meta">
        {home ? (
          <MapPin aria-hidden="true" />
        ) : (
          <>
            {categoryName(item.category)} <span aria-hidden="true">/</span>{" "}
          </>
        )}
        {locationLabel(item)}
      </p>
      <h3>{item.name}</h3>
      <div className="gear-card-actions">
        <p className="gear-price">
          <strong>{bdt(item.dailyRate)}</strong> <span>/ day</span>
          {item.rentalType !== "daily" ? (
            <small className="gear-period">
              {bdt(item.price)} / {rentalUnits[item.rentalType]}
            </small>
          ) : null}
        </p>
        <Link
          className="text-link"
          href={destination}
          prefetch={false}
          aria-label={`View details for ${item.name}`}
        >
          View details <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
