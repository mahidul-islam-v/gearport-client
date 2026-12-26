import { ArrowRight, MapPin, Search } from "lucide-react";
import { useId, type FormEventHandler, type ReactNode } from "react";

type SearchField = "q" | "location";

const locationSuggestions = [
  "Banani, Dhaka",
  "Dhanmondi, Dhaka",
  "Khulshi, Chattogram",
  "Mirpur, Dhaka",
  "Uttara, Dhaka",
  "Zindabazar, Sylhet",
];

export function GearSearch({
  query,
  location,
  dates,
  onSubmit,
  onFieldChange,
  disabled = false,
  home = false,
}: {
  query?: string;
  location?: string;
  dates?: ReactNode;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  onFieldChange?: (field: SearchField, value: string) => void;
  disabled?: boolean;
  home?: boolean;
}) {
  const list = useId();

  return (
    <form
      className={
        home
          ? "gear-search gear-search-home"
          : "gear-search gear-search-catalog"
      }
      action="/equipment"
      method="get"
      role="search"
      aria-label="Find equipment"
      onSubmit={onSubmit}
    >
      <label className="search-field search-query">
        <Search aria-hidden="true" />
        <span className="sr-only">
          {home ? "What do you need?" : "Name or category"}
        </span>
        <input
          name="q"
          type="search"
          maxLength={120}
          placeholder={home ? "What do you need?" : "Name or category"}
          disabled={disabled}
          value={onFieldChange ? (query ?? "") : undefined}
          defaultValue={onFieldChange ? undefined : query}
          onChange={
            onFieldChange
              ? (event) => onFieldChange("q", event.target.value)
              : undefined
          }
        />
      </label>
      <label className="search-field search-location">
        <MapPin aria-hidden="true" />
        <span className="sr-only">Location</span>
        <input
          name="location"
          type="text"
          maxLength={100}
          placeholder={home ? "Location" : "All Bangladesh"}
          disabled={disabled}
          value={onFieldChange ? (location ?? "") : undefined}
          defaultValue={onFieldChange ? undefined : location}
          onChange={
            onFieldChange
              ? (event) => onFieldChange("location", event.target.value)
              : undefined
          }
          list={list}
          autoComplete="off"
        />
        <datalist id={list}>
          {locationSuggestions.map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
      </label>
      {dates}
      <button
        className="button button-primary search-submit"
        type="submit"
        disabled={disabled}
      >
        Search <ArrowRight aria-hidden="true" />
      </button>
    </form>
  );
}
