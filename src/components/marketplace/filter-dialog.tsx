"use client";

import { useRef, useState, type RefObject } from "react";

import { Dialog } from "@/components/ui/dialog";
import {
  categories,
  rentalTypes,
  type CatalogQuery,
} from "@/features/marketplace/equipment";

type Filters = Pick<
  CatalogQuery,
  "category" | "rentalType" | "min" | "max" | "available"
>;

export function FilterDialog({
  query,
  trigger,
  onClose,
  onApply,
}: {
  query: CatalogQuery;
  trigger: RefObject<HTMLElement | null>;
  onClose: () => void;
  onApply: (filters: Filters) => void;
}) {
  const [error, setError] = useState("");
  const maxField = useRef<HTMLInputElement>(null);

  return (
    <Dialog
      title="Filters"
      variant="filters"
      trigger={trigger}
      onClose={onClose}
    >
      <form
        className="filter-form"
        onChange={() => error && setError("")}
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const min = String(data.get("min") ?? "");
          const max = String(data.get("max") ?? "");
          if (min && max && Number(min) > Number(max)) {
            setError(
              "Enter a maximum price greater than or equal to the minimum.",
            );
            maxField.current?.focus();
            return;
          }
          onApply({
            category:
              categories.find(({ key }) => key === data.get("category"))?.key ??
              "",
            rentalType:
              rentalTypes.find((type) => type === data.get("rentalType")) ?? "",
            min,
            max,
            available:
              data.get("available") === "on"
                ? "1"
                : query.available === "0"
                  ? "0"
                  : "",
          });
        }}
      >
        <label className="form-field">
          Category
          <select name="category" defaultValue={query.category}>
            <option value="">All categories</option>
            {categories.map(({ key, name }) => (
              <option value={key} key={key}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label className="form-field">
          Rental type
          <select name="rentalType" defaultValue={query.rentalType}>
            <option value="">All rental types</option>
            {rentalTypes.map((type) => (
              <option value={type} key={type}>
                {type[0].toUpperCase() + type.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <div className="filter-prices">
          <label className="form-field">
            Min BDT / day
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min={0}
              max={9999999}
              name="min"
              defaultValue={query.min}
            />
          </label>
          <label className="form-field">
            Max BDT / day
            <input
              ref={maxField}
              type="number"
              inputMode="decimal"
              step="0.01"
              min={0}
              max={9999999}
              name="max"
              defaultValue={query.max}
              aria-describedby={error ? "filter-error" : undefined}
              aria-invalid={Boolean(error)}
            />
          </label>
        </div>
        {error ? (
          <p id="filter-error" className="field-error" role="alert">
            {error}
          </p>
        ) : null}
        <label className="check-field">
          <input
            type="checkbox"
            name="available"
            defaultChecked={query.available === "1"}
          />{" "}
          Available only
        </label>
        <div className="dialog-actions">
          <button type="submit" className="button button-primary">
            Show results
          </button>
        </div>
      </form>
    </Dialog>
  );
}
