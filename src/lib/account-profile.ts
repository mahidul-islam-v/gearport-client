import "server-only";

import { headers } from "next/headers";
import { z } from "zod";

import { getAuth } from "@/lib/auth-server";
import { roles } from "@/lib/identity";

const profileSchema = z.object({
  data: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    role: z.enum(roles),
  }),
});

export async function readAccountProfile(id: string) {
  const base = process.env.GEARPORT_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!base) return null;

  try {
    const auth = await getAuth();
    if (!auth) return null;
    const { token } = await auth.api.getToken({ headers: await headers() });
    const response = await fetch(
      new URL(`/api/users/${encodeURIComponent(id)}`, base),
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) return null;
    const profile = profileSchema.safeParse(await response.json());
    return profile.success && profile.data.data.id === id
      ? profile.data.data
      : null;
  } catch {
    return null;
  }
}
