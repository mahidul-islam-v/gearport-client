"use client";

import { CalendarDays, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import {
  bdt,
  catalogHref,
  categoryName,
  sortOrders,
  type CatalogQuery,
} from "@/features/marketplace/equipment";
import { formatDate, inclusiveDays } from "@/lib/dates";
import { DateDialog } from "./date-dialog";
import { FilterDialog } from "./filter-dialog";
import { GearSearch } from "./gear-search";

export const clearRefinements = {
  category: "",
  rentalType: "",
  min: "",
  max: "",
  available: "",
  dates: { start: "", end: "" },
  quantity: "",
} as const;

function activeFilters(
  query: CatalogQuery,
): { label: string; reset: Partial<CatalogQuery> }[] {
  const filters = [];
  if (query.q) filters.push({ label: query.q, reset: { q: "" } });
  if (query.location)
    filters.push({ label: query.location, reset: { location: "" } });
  if (query.category)
    filters.push({
      label: categoryName(query.category),
      reset: { category: "" as const },
    });
  if (query.rentalType)
    filters.push({
      label: query.rentalType[0].toUpperCase() + query.rentalType.slice(1),
      reset: { rentalType: "" as const },
    });
  if (query.min || query.max) {
    const label =
      query.min && query.max
        ? `${bdt(Number(query.min))}–${bdt(Number(query.max))}`
        : query.min
          ? `From ${bdt(Number(query.min))}`
          : `Up to ${bdt(Number(query.max))}`;
    filters.push({ label, reset: { min: "", max: "" } });
  }
  if (query.available)
    filters.push({
      label: query.available === "1" ? "Available only" : "Unavailable only",
      reset: { available: "" as const },
    });
  if (query.quantity)
    filters.push({
      label: `${query.quantity} units requested`,
      reset: { quantity: "" },
    });
  if (query.dates.start)
    filters.push({
      label: `${formatDate(query.dates.start)} – ${formatDate(query.dates.end)}`,
      reset: { dates: clearRefinements.dates },
    });
  return filters;
}

export function CatalogControls({
  query,
  earliest,
  loading = false,
}: {
  query: CatalogQuery;
  earliest: string;
  loading?: boolean;
}) {
  const [overlay, setOverlay] = useState<"dates" | "filters" | null>(null);
  const [pending, startTransition] = useTransition();
  const appliedSearch = { q: query.q, location: query.location };
  const [search, setSearch] = useState({
    applied: appliedSearch,
    draft: appliedSearch,
  });
  const trigger = useRef<HTMLElement>(null);
  const router = useRouter();
  const chips = activeFilters(query);
  const dateCount = inclusiveDays(query.dates);
  const hasRefinements = chips.some(
    ({ reset }) => !("q" in reset) && !("location" in reset),
  );
  const close = () => setOverlay(null);

  if (
    search.applied.q !== appliedSearch.q ||
    search.applied.location !== appliedSearch.location
  ) {
    // Reconcile navigation, history and cleared chips without remounting either input.
    setSearch({ applied: appliedSearch, draft: appliedSearch });
  }

  function update(patch: Partial<CatalogQuery>) {
    const href = catalogHref({ ...query, ...patch, page: 1 });
    startTransition(() => router.push(href, { scroll: false }));
  }

  const desktopFilters = [
    { name: "Category", active: Boolean(query.category) },
    { name: "Rental type", active: Boolean(query.rentalType) },
    { name: "Price range", active: Boolean(query.min || query.max) },
    { name: "Availability", active: Boolean(query.available) },
  ];

  return (
    <div className="catalog-controls">
      <GearSearch
        query={search.draft.q}
        location={search.draft.location}
        disabled={loading}
        onFieldChange={(field, value) =>
          setSearch((previous) => ({
            ...previous,
            draft: { ...previous.draft, [field]: value },
          }))
        }
        onSubmit={(event) => {
          event.preventDefault();
          const draft = {
            q: search.draft.q.trim(),
            location: search.draft.location.trim(),
          };
          setSearch((previous) => ({ ...previous, draft }));
          update(draft);
        }}
        dates={
          <button
            type="button"
            className="catalog-dates-wide"
            disabled={loading}
            aria-haspopup="dialog"
            aria-expanded={overlay === "dates"}
            onClick={(event) => {
              trigger.current = event.currentTarget;
              setOverlay("dates");
            }}
          >
            <CalendarDays aria-hidden="true" />
            {dateCount
              ? `Dates · ${dateCount} ${dateCount === 1 ? "day" : "days"}`
              : "Add dates"}
          </button>
        }
      />
      <div className="catalog-toolbar">
        <div className="catalog-filter-buttons">
          <button
            type="button"
            className="button button-secondary all-filters"
            disabled={loading}
            aria-haspopup="dialog"
            aria-expanded={overlay === "filters"}
            onClick={(event) => {
              trigger.current = event.currentTarget;
              setOverlay("filters");
            }}
          >
            <SlidersHorizontal aria-hidden="true" /> Filters
          </button>
          <button
            type="button"
            className="button button-secondary catalog-dates-compact"
            disabled={loading}
            aria-haspopup="dialog"
            aria-expanded={overlay === "dates"}
            onClick={(event) => {
              trigger.current = event.currentTarget;
              setOverlay("dates");
            }}
          >
            <CalendarDays aria-hidden="true" />
            {dateCount
              ? `Dates · ${dateCount} ${dateCount === 1 ? "day" : "days"}`
              : "Dates"}
          </button>
          {desktopFilters.map(({ name, active }) => (
            <button
              key={name}
              type="button"
              className="button button-secondary named-filter"
              disabled={loading}
              data-applied={active || undefined}
              aria-haspopup="dialog"
              aria-label={active ? `${name}, filter applied` : name}
              onClick={(event) => {
                trigger.current = event.currentTarget;
                setOverlay("filters");
              }}
            >
              {name} <ChevronDown aria-hidden="true" />
            </button>
          ))}
        </div>
        <label className="sort-field">
          <span>Sort by</span>
          <select
            value={query.sort}
            disabled={loading}
            onChange={(event) =>
              update({ sort: event.target.value as CatalogQuery["sort"] })
            }
          >
            {Object.entries(sortOrders).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {chips.length ? (
        <div className="active-filters" aria-label="Applied filters">
          {chips.map(({ label, reset }, index) => (
            <button
              key={Object.keys(reset).join()}
              type="button"
              className="filter-chip"
              aria-label={`Remove ${label}`}
              onClick={(event) => {
                const siblings =
                  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(
                    "button.filter-chip",
                  );
                const focus =
                  siblings?.[index + 1] ??
                  siblings?.[index - 1] ??
                  document.getElementById("equipment-heading");
                focus?.focus({ preventScroll: true });
                update(reset);
              }}
            >
              <span>{label}</span>
              <X aria-hidden="true" />
            </button>
          ))}
          {hasRefinements ? (
            <button
              type="button"
              className="text-link"
              onClick={() => {
                document
                  .getElementById("equipment-heading")
                  ?.focus({ preventScroll: true });
                update(clearRefinements);
              }}
            >
              Clear filters
            </button>
          ) : null}
        </div>
      ) : null}
      {pending ? (
        <p className="sr-only" role="status">
          Updating equipment…
        </p>
      ) : null}
      {overlay === "dates" ? (
        <DateDialog
          trigger={trigger}
          earliest={earliest}
          value={query.dates}
          onClose={close}
          onApply={(dates) => {
            close();
            update({ dates });
          }}
        />
      ) : null}
      {overlay === "filters" ? (
        <FilterDialog
          trigger={trigger}
          query={query}
          onClose={close}
          onApply={(filters) => {
            close();
            update(filters);
          }}
        />
      ) : null}
    </div>
  );
}
