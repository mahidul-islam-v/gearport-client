import { ArrowUpRight, Heart, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { accountHref } from "@/lib/return-path";
import {
  bdt,
  categoryName,
  equipmentPath,
  locationLabel,
  type EquipmentSummary,
} from "@/features/marketplace/equipment";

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
}: {
  item: EquipmentSummary;
  variant?: "home" | "catalog";
}) {
  const home = variant === "home";
  const destination = equipmentPath(item.id);

  return (
    <article className={`gear-card gear-card-${variant}`}>
      <div className="gear-card-photo">
        <Image
          src={item.image.src}
          alt={item.image.alt}
          fill
          sizes={cardsImageSizes}
        />
        <Availability available={item.available} />
        {home ? null : (
          <Link
            className="icon-button photo-action"
            href={accountHref("login", destination)}
            aria-label={`Log in to save ${item.name} to favorites`}
          >
            <Heart aria-hidden="true" />
          </Link>
        )}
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
        </p>
        <Link
          className="text-link"
          href={destination}
          aria-label={`View details for ${item.name}`}
        >
          View details <ArrowUpRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
