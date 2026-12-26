const equipmentReturnPath = /^\/equipment\/[a-z0-9][a-z0-9-]{0,79}$/i;
const dashboardReturnPath =
  /^\/dashboard(?:\/(?:customer|owner|admin)(?:\/[a-z][a-z-]{0,39})?)?$/;

export function readReturnPath(value: string) {
  return equipmentReturnPath.test(value) || dashboardReturnPath.test(value)
    ? value
    : "";
}

export function accountHref(mode: "login" | "register", returnTo?: string) {
  const destination = returnTo && readReturnPath(returnTo);
  return destination
    ? `/${mode}?returnTo=${encodeURIComponent(destination)}`
    : `/${mode}`;
}
