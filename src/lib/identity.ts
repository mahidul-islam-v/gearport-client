export const roles = ["customer", "owner", "admin"] as const;
export type Role = (typeof roles)[number];

export const roleLabel: Record<Role, string> = {
  customer: "Customer",
  owner: "Owner",
  admin: "Admin",
};

export function isRole(value: unknown): value is Role {
  return roles.some((role) => role === value);
}

export function dashboardHref(role: Role) {
  return `/dashboard/${role}`;
}

export const passwordHelp =
  "Use at least 6 characters, including uppercase and lowercase.";

export function isRegistrationPassword(value: unknown) {
  return (
    typeof value === "string" &&
    value.length >= 6 &&
    value.length <= 128 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value)
  );
}

export function isProfilePhoto(value: unknown) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}
