const equipmentReturnPath = /^\/equipment\/[a-z0-9][a-z0-9-]{0,79}$/i;

export function readReturnPath(value: string) {
  return equipmentReturnPath.test(value) ? value : "";
}

export function accountHref(mode: "login" | "register", returnTo?: string) {
  const destination = returnTo && readReturnPath(returnTo);
  return destination
    ? `/${mode}?returnTo=${encodeURIComponent(destination)}`
    : `/${mode}`;
}
