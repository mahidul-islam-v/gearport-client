"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import {
  bdt,
  categoryName,
  equipmentPath,
  locationLabel,
  rentalUnits,
  type EquipmentDetail as EquipmentDetailData,
} from "@/features/marketplace/equipment";
import type { MarketplaceResult } from "@/features/marketplace/response";
import type { BookingDraft } from "@/features/transactions/booking";
import {
  formatDate,
  formatDuration,
  inclusiveDays,
  type DateRange,
} from "@/lib/dates";
import { DateDialog } from "./date-dialog";
import { BookingDialog } from "./booking-dialog";
import { Availability } from "./equipment-card";
import { FavoriteButton } from "./favorite-button";

export function EquipmentDetail({
  item,
  earliest,
  favorite,
  catalogPath = "/equipment",
  customer,
  rental,
  from,
  review,
}: {
  item: EquipmentDetailData;
  earliest: string;
  favorite: MarketplaceResult<boolean> | null;
  catalogPath?: string;
  customer: boolean;
  rental: { dates: DateRange; quantity: string };
  from?: string;
  review?: BookingDraft;
}) {
  const router = useRouter();
  const [checking, startTransition] = useTransition();
  const [photo, setPhoto] = useState(0);
  const [showDates, setShowDates] = useState(false);
  const dateTrigger = useRef<HTMLButtonElement>(null);
  const [showBooking, setShowBooking] = useState(Boolean(review));
  const bookingTrigger = useRef<HTMLButtonElement>(null);
  const gallery = item.gallery.length ? item.gallery : [item.image];
  const current = gallery[photo] ?? gallery[0];
  const { dates } = rental;
  const length = inclusiveDays(dates);
  const quantity = Number(rental.quantity || "1");
  const [title, ...titleRest] = item.name.split(" + ");
  const initials = item.owner
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0))
    .join("")
    .toUpperCase();

  function movePhoto(step: number) {
    setPhoto((index) => (index + step + gallery.length) % gallery.length);
  }

  return (
    <article className="wrap detail">
      <nav className="detail-breadcrumb" aria-label="Breadcrumb">
        <Link href="/" className="desktop-crumb">
          Home
        </Link>
        <span className="desktop-crumb" aria-hidden="true">
          /
        </span>
        <Link href={catalogPath}>
          <ArrowLeft aria-hidden="true" />{" "}
          {catalogPath.startsWith("/dashboard/customer/favorites")
            ? "Favorites"
            : "All equipment"}
        </Link>
        <span className="desktop-crumb" aria-hidden="true">
          /
        </span>
        <span className="desktop-crumb">{categoryName(item.category)}</span>
      </nav>
      <div className="detail-grid">
        <div className="detail-gallery">
          <div className="detail-photo">
            <Image
              src={current.src}
              alt={current.alt}
              fill
              sizes="(min-width: 1440px) 700px, (min-width: 1280px) 50vw, 92vw"
            />
            {gallery.length > 1 ? (
              <div className="gallery-navigation">
                <button
                  className="icon-button photo-action"
                  aria-label="Previous equipment photo"
                  type="button"
                  onClick={() => movePhoto(-1)}
                >
                  <ChevronLeft aria-hidden="true" />
                </button>
                <p role="status">
                  Photo {Math.min(photo + 1, gallery.length)} of{" "}
                  {gallery.length}
                </p>
                <button
                  className="icon-button photo-action"
                  aria-label="Next equipment photo"
                  type="button"
                  onClick={() => movePhoto(1)}
                >
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
        <div className="detail-panel">
          <div className="detail-kicker">
            <p>
              {categoryName(item.category)} <span aria-hidden="true">/</span>{" "}
              {item.rentalType}
            </p>
            <Availability available={item.available} />
          </div>
          <h1>
            {title}
            {titleRest.length ? <span> + {titleRest.join(" + ")}</span> : null}
          </h1>
          <div className="detail-location">
            <p>
              <MapPin aria-hidden="true" />
              {locationLabel(item)}
            </p>
            <strong role="status">
              {checking
                ? "Checking availability…"
                : item.availableQuantity
                  ? `${item.availableQuantity} available${length ? " for these dates" : " today"}`
                  : `No units available${length ? " for these dates" : " today"}`}
            </strong>
          </div>
          <div className="detail-action-wrap">
            <div className="detail-rate">
              <strong>{bdt(item.dailyRate)}</strong> <span>/ day</span>
            </div>
            <button
              ref={bookingTrigger}
              className="button button-primary detail-book"
              type="button"
              aria-disabled={checking || undefined}
              disabled={!customer}
              aria-haspopup="dialog"
              aria-expanded={showBooking}
              onClick={() => {
                if (!checking) setShowBooking(true);
              }}
            >
              Book now
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
          <p className="detail-estimates">
            {item.rentalType === "daily" ? (
              <>
                {bdt(item.dailyRate * 7)} for 7 days ·{" "}
                {bdt(item.dailyRate * 30)} for 30 days
                <br />
                Estimates at the daily rate.
              </>
            ) : (
              <>
                {bdt(item.price)} / {rentalUnits[item.rentalType]}
                <br />
                The daily rate is an estimate.
              </>
            )}
          </p>
          {favorite ? (
            <FavoriteButton id={item.id} name={item.name} initial={favorite} />
          ) : null}
          <p className="detail-note">
            {!customer
              ? "Booking and favorites are available in Customer accounts."
              : "You’ll review availability and the total before paying."}
          </p>
          {length ? (
            <div className="rental-estimate" role="status">
              <h2>Rental dates</h2>
              <p>
                {formatDate(dates.start)} to {formatDate(dates.end)} ·{" "}
                {formatDuration(length)}
              </p>
              <p>
                {quantity} {quantity === 1 ? "unit" : "units"} requested
              </p>
              {!checking && !item.available ? (
                <p>Choose another range to check availability.</p>
              ) : null}
            </div>
          ) : null}
          {customer ? (
            <button
              ref={dateTrigger}
              className="button button-secondary detail-dates"
              type="button"
              aria-haspopup="dialog"
              aria-expanded={showDates}
              aria-disabled={checking || undefined}
              onClick={() => {
                if (!checking) setShowDates(true);
              }}
            >
              {length ? "Change dates" : "Check dates"}
              <CalendarDays aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
      <div className="detail-facts">
        <section>
          <h2>What’s included</h2>
          <p>{item.included}</p>
          <h3>Condition</h3>
          <p>{item.condition}</p>
          <h3>Brand and model</h3>
          <p>
            {item.brand} {item.model}
          </p>
        </section>
        <section>
          <h2>Owner and rental terms</h2>
          <p className="detail-owner">
            <span aria-hidden="true">{initials}</span> {item.owner}
          </p>
          <p>{item.terms}</p>
        </section>
      </div>
      {showDates ? (
        <DateDialog
          value={dates}
          earliest={earliest}
          trigger={dateTrigger}
          onClose={() => setShowDates(false)}
          onApply={(range) => {
            setShowDates(false);
            startTransition(() =>
              router.push(
                equipmentPath(item.id, { ...rental, dates: range }, from),
                { scroll: false },
              ),
            );
          }}
        />
      ) : null}
      {customer ? (
        <BookingDialog
          key={`${dates.start}:${dates.end}:${rental.quantity}`}
          item={item}
          earliest={earliest}
          trigger={bookingTrigger}
          initial={
            review ?? {
              ...dates,
              quantity: rental.quantity || "1",
              contactNumber: "",
              deliveryAddress: "",
              notes: "",
            }
          }
          open={showBooking}
          onClose={() => setShowBooking(false)}
        />
      ) : null}
    </article>
  );
}
