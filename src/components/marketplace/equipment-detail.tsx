"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

import {
  bdt,
  categoryName,
  locationLabel,
  type EquipmentDetail as EquipmentDetailData,
} from "@/features/marketplace/equipment";
import {
  formatDate,
  formatDuration,
  inclusiveDays,
  type DateRange,
} from "@/lib/dates";
import { DateDialog } from "./date-dialog";
import { Availability } from "./equipment-card";

type FavoriteAction = {
  saved: boolean;
  busy?: boolean;
  error?: string;
  toggle: () => void;
};

export function EquipmentDetail({
  item,
  earliest,
  unavailableDates,
  favorite,
  catalogPath = "/equipment",
  customer = true,
}: {
  item: EquipmentDetailData;
  earliest: string;
  unavailableDates?: readonly string[];
  favorite?: FavoriteAction;
  catalogPath?: string;
  customer?: boolean;
}) {
  const [photo, setPhoto] = useState(0);
  const [showDates, setShowDates] = useState(false);
  const [dates, setDates] = useState<DateRange>({ start: "", end: "" });
  const dateTrigger = useRef<HTMLButtonElement>(null);
  const gallery = item.gallery.length ? item.gallery : [item.image];
  const current = gallery[photo] ?? gallery[0];
  const length = inclusiveDays(dates);
  const canBook = item.available && item.units > 0;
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
          <ArrowLeft aria-hidden="true" /> All equipment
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
            <Availability available={canBook} />
          </div>
          <h1>
            {item.name.includes(" + ") ? (
              <>
                {item.name.split(" + ")[0]}
                <span>+ {item.name.split(" + ")[1]}</span>
              </>
            ) : (
              item.name
            )}
          </h1>
          <div className="detail-location">
            <p>
              <MapPin aria-hidden="true" />
              {locationLabel(item)}
            </p>
            <strong>
              {canBook ? `${item.units} available` : "No units available"}
            </strong>
          </div>
          <div className="detail-action-wrap">
            <div className="detail-rate">
              <strong>{bdt(item.dailyRate)}</strong> <span>/ day</span>
            </div>
            <button
              ref={dateTrigger}
              className="button button-primary detail-book"
              type="button"
              disabled={!canBook || !customer}
              aria-haspopup="dialog"
              aria-expanded={showDates}
              onClick={() => setShowDates(true)}
            >
              {length ? "Change dates" : "Book now"}
              {length ? (
                <CalendarDays aria-hidden="true" />
              ) : (
                <ArrowRight aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="detail-estimates">
            {bdt(item.dailyRate * 7)} for 7 days · {bdt(item.dailyRate * 30)}{" "}
            for 30 days
            <br />
            Estimates at the daily rate.
          </p>
          <button
            type="button"
            className="button button-secondary detail-favorite"
            disabled={!customer || !favorite || favorite.busy}
            aria-pressed={favorite?.saved ?? false}
            onClick={favorite?.toggle}
          >
            <Heart aria-hidden="true" />{" "}
            {favorite?.busy
              ? "Saving…"
              : favorite?.saved
                ? "Saved"
                : "Save to favorites"}
          </button>
          {customer && !favorite ? (
            <p className="detail-note">Account favorites are coming soon.</p>
          ) : null}
          {favorite?.error ? (
            <p className="field-error" role="alert">
              {favorite.error}
            </p>
          ) : null}
          <p className="detail-note">
            {!customer
              ? "Booking and favorites are available in Customer accounts."
              : canBook
                ? "You’ll review the total before paying."
                : "Check back for availability."}
          </p>
          {length ? (
            <div className="rental-estimate" role="status">
              <h2>Rental estimate</h2>
              <p>
                {formatDate(dates.start)} to {formatDate(dates.end)} ·{" "}
                {formatDuration(length)}
              </p>
              <p>
                {formatDuration(length)} × {bdt(item.dailyRate)} for one unit
              </p>
              <strong>{bdt(length * item.dailyRate)}</strong>
              <p>Booking will be available when checkout is connected.</p>
            </div>
          ) : null}
        </div>
      </div>
      <div className="detail-facts">
        <section>
          <h2>What’s included</h2>
          <p>{item.included}</p>
          <h3>Condition</h3>
          <p>{item.condition}</p>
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
          unavailable={unavailableDates}
          onClose={() => setShowDates(false)}
          onApply={(range) => {
            setDates(range);
            setShowDates(false);
          }}
        />
      ) : null}
    </article>
  );
}
