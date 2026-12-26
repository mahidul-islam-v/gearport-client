"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type RefObject } from "react";

import { Dialog } from "@/components/ui/dialog";
import {
  dateKey,
  formatDate,
  formatDuration,
  inclusiveDays,
  parseDate,
  shiftDate,
  type DateRange,
} from "@/lib/dates";

const dayLabels = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "full",
  timeZone: "UTC",
});
const monthFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function monthStart(date: Date, offset = 0) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset));
}

function monthShift(date: Date, offset: number) {
  const month = monthStart(date, offset);
  const monthEnd = shiftDate(monthStart(month, 1), -1);
  return shiftDate(
    month,
    Math.min(date.getUTCDate(), monthEnd.getUTCDate()) - 1,
  );
}

type DateDialogProps = {
  value: DateRange;
  earliest: string;
  trigger: RefObject<HTMLElement | null>;
  onClose: () => void;
  onApply: (range: DateRange) => void;
  unavailable?: readonly string[];
};

export function DateDialog({
  value,
  earliest,
  trigger,
  onClose,
  onApply,
  unavailable = [],
}: DateDialogProps) {
  const [draft, setDraft] = useState(value);
  const [active, setActive] = useState(
    () => parseDate(value.start) ?? new Date(earliest),
  );
  const [error, setError] = useState("");
  const firstInput = useRef<HTMLInputElement>(null);
  const lastInput = useRef<HTMLInputElement>(null);
  const calendar = useRef<HTMLDivElement>(null);
  const focusOnDate = useRef(false);
  const activeKey = dateKey(active);
  const month = monthStart(active);
  const monthLabel = monthFormatter.format(month);
  const daysInMonth = shiftDate(monthStart(month, 1), -1).getUTCDate();
  const numberOfWeeks = Math.ceil((month.getUTCDay() + daysInMonth) / 7);
  const firstGridDate = shiftDate(month, -month.getUTCDay());
  const length = inclusiveDays(draft);

  function updateDate(key: keyof DateRange, date: string) {
    setDraft((range) => ({ ...range, [key]: date }));
    const parsed = parseDate(date);
    if (parsed && date >= earliest) setActive(parsed);
    setError("");
  }

  function selectDay(key: string) {
    if (key < earliest || unavailable.includes(key)) return;
    if (!draft.start || draft.end || key < draft.start) {
      setDraft({ start: key, end: "" });
    } else {
      setDraft({ start: draft.start, end: key });
    }
    setActive(new Date(key));
    setError("");
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    const arrowOffsets: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    let next: Date;
    if (event.key in arrowOffsets) {
      next = shiftDate(date, arrowOffsets[event.key]);
    } else if (event.key === "Home" || event.key === "End") {
      next = shiftDate(
        date,
        event.key === "Home" ? -date.getUTCDay() : 6 - date.getUTCDay(),
      );
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      const step = event.shiftKey ? 12 : 1;
      next = monthShift(date, event.key === "PageUp" ? -step : step);
    } else {
      return;
    }

    event.preventDefault();
    if (next.getUTCFullYear() < 1900 || next.getUTCFullYear() > 9999) return;
    const clamped = dateKey(next) < earliest ? new Date(earliest) : next;
    if (dateKey(clamped) === activeKey) return;

    focusOnDate.current = true;
    setActive(clamped);
  }

  function apply() {
    if (!draft.start || draft.start < earliest) {
      setError("Choose a start date on or after today.");
      firstInput.current?.focus();
      return;
    }
    if (!length || !draft.end) {
      setError("Choose an end date on or after the start date.");
      lastInput.current?.focus();
      return;
    }
    if (length > 366) {
      setError("Choose a range of 366 days or fewer.");
      lastInput.current?.focus();
      return;
    }
    if (unavailable.some((date) => date >= draft.start && date <= draft.end)) {
      setError(
        "Some dates in this range are unavailable. Choose a different range.",
      );
      firstInput.current?.focus();
      return;
    }
    onApply(draft);
  }

  return (
    <Dialog
      title="Rental dates"
      variant="dates"
      trigger={trigger}
      onClose={onClose}
    >
      <div className="date-fields">
        <label className="form-field">
          Start date
          <input
            ref={firstInput}
            type="date"
            min={earliest}
            max="9999-12-31"
            value={draft.start}
            onChange={(event) => updateDate("start", event.target.value)}
            aria-describedby={error ? "date-error" : undefined}
          />
        </label>
        <label className="form-field">
          End date
          <input
            ref={lastInput}
            type="date"
            min={draft.start || earliest}
            max="9999-12-31"
            value={draft.end}
            onChange={(event) => updateDate("end", event.target.value)}
            aria-describedby={error ? "date-error" : undefined}
          />
        </label>
      </div>
      <div className="calendar" ref={calendar}>
        <div className="calendar-heading">
          <button
            type="button"
            className="icon-button"
            aria-label="Previous month"
            disabled={dateKey(shiftDate(month, -1)) < earliest}
            onClick={() => {
              const previous = monthShift(active, -1);
              setActive(
                dateKey(previous) < earliest ? new Date(earliest) : previous,
              );
            }}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <h3 aria-live="polite">{monthLabel}</h3>
          <button
            type="button"
            className="icon-button"
            aria-label="Next month"
            disabled={monthStart(month, 1).getUTCFullYear() > 9999}
            onClick={() => setActive(monthShift(active, 1))}
          >
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
        <div role="grid" aria-label={monthLabel}>
          <div role="row" className="calendar-week">
            {dayLabels.map((label) => (
              <span key={label} role="columnheader">
                {label}
              </span>
            ))}
          </div>
          {Array.from({ length: numberOfWeeks }, (_, week) => (
            <div role="row" className="calendar-week" key={week}>
              {dayLabels.map((_, day) => {
                const date = shiftDate(firstGridDate, week * 7 + day);
                if (date.getUTCMonth() !== month.getUTCMonth())
                  return <span key={day} role="gridcell" />;
                const key = dateKey(date);
                const disabled = key < earliest || unavailable.includes(key);
                const endpoint =
                  !disabled && (key === draft.start || key === draft.end);
                const selected =
                  endpoint ||
                  (!disabled &&
                    length > 0 &&
                    key > draft.start &&
                    key < draft.end);
                const selectionLabel =
                  key === draft.start && key === draft.end
                    ? ", start and end date"
                    : key === draft.start
                      ? ", start date"
                      : key === draft.end
                        ? ", end date"
                        : "";
                return (
                  <span key={day} role="gridcell" aria-selected={selected}>
                    <button
                      ref={
                        key === activeKey
                          ? (button) => {
                              if (button && focusOnDate.current) {
                                focusOnDate.current = false;
                                button.focus({ preventScroll: true });
                                button.scrollIntoView({ block: "nearest" });
                              }
                            }
                          : undefined
                      }
                      type="button"
                      tabIndex={key === activeKey ? 0 : -1}
                      aria-label={`${dateFormatter.format(date)}${selectionLabel}${disabled ? ", unavailable" : ""}`}
                      aria-current={key === earliest ? "date" : undefined}
                      aria-disabled={disabled || undefined}
                      data-endpoint={endpoint || undefined}
                      onKeyDown={(event) => navigate(event, date)}
                      onClick={() => selectDay(key)}
                    >
                      {date.getUTCDate()}
                    </button>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="date-summary">
        <p role="status">
          {length ? (
            <>
              {formatDate(draft.start)} to {formatDate(draft.end)} ·{" "}
              {formatDuration(length)}
            </>
          ) : draft.start ? (
            <>{formatDate(draft.start)} · Choose an end date</>
          ) : (
            "Both dates count toward the rental."
          )}
        </p>
        {error ? (
          <p id="date-error" role="alert" className="field-error">
            {error}
          </p>
        ) : null}
      </div>
      <div className="dialog-actions">
        <button
          type="button"
          className="button button-secondary"
          onClick={() => onApply({ start: "", end: "" })}
        >
          Clear dates
        </button>
        <button type="button" className="button button-primary" onClick={apply}>
          Apply dates
        </button>
      </div>
    </Dialog>
  );
}
