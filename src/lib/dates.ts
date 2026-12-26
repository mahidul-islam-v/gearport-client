export type DateRange = { start: string; end: string };

const dayLength = 86_400_000;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const dateLabel = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const dhakaDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Dhaka" });

export function businessToday() {
  return dhakaDate.format(new Date());
}

export function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function parseDate(value: string) {
  if (!datePattern.test(value) || value < "1900-01-01" || value > "9999-12-31")
    return null;

  const date = new Date(value);
  return Number.isFinite(date.getTime()) && dateKey(date) === value
    ? date
    : null;
}

export function inclusiveDays({ start, end }: DateRange) {
  const from = parseDate(start);
  const to = parseDate(end);
  if (!from || !to || to < from) return 0;
  return (to.getTime() - from.getTime()) / dayLength + 1;
}

export function shiftDate(date: Date, days: number) {
  return new Date(date.getTime() + days * dayLength);
}

export function formatDate(value: string) {
  const date = parseDate(value);
  return date ? dateLabel.format(date) : "";
}

export function formatDuration(days: number) {
  return `${days} ${days === 1 ? "day" : "days"}`;
}
