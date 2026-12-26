const listingId = "(?:[a-f0-9]{24}|gp-[a-z0-9]{1,20})";
const equipmentReturnPath = new RegExp(`^/equipment/${listingId}$`);
const dashboardReturnPath =
  /^\/dashboard(?:\/(?:customer|owner|admin)(?:\/[a-z][a-z-]{0,39})?)?$/;
const listingReturnPath = new RegExp(
  `^/dashboard/(?:owner|admin)/equipment/${listingId}(?:/edit)?$`,
);
const checkoutReturnPath = /^\/checkout\/[a-f0-9]{24}(?:\/status)?$/;
const bookingReturnPath =
  /^\/dashboard\/(?:customer\/rentals|owner\/rental-history|admin\/rentals)(?:\/[a-f0-9]{24})?$/;

export function readReturnPath(value: string) {
  if (value.length > 6000 || /[\s#\\]/u.test(value)) return "";
  const [path, query = ""] = value.split("?", 2);
  const equipment = equipmentReturnPath.test(path);
  const checkout = checkoutReturnPath.test(path);
  const booking = bookingReturnPath.test(path);
  if (
    !equipment &&
    !checkout &&
    !booking &&
    !dashboardReturnPath.test(path) &&
    !listingReturnPath.test(path)
  )
    return "";
  const allowedQuery = equipment
    ? ["start", "end", "quantity", "from", "review"]
    : checkout
      ? ["return"]
      : booking
        ? ["q", "status", "sort", "page"]
        : ["q", "status", "page"];
  const params = new URLSearchParams(query);
  if (Array.from(params.keys()).some((key) => !allowedQuery.includes(key)))
    return "";
  return `${path}${params.size ? `?${params}` : ""}`;
}

export function accountHref(mode: "login" | "register", returnTo?: string) {
  const destination = returnTo && readReturnPath(returnTo);
  return destination
    ? `/${mode}?returnTo=${encodeURIComponent(destination)}`
    : `/${mode}`;
}
