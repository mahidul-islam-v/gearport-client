import "server-only";

import { headers } from "next/headers";
import { cache } from "react";

import { getAuth, readSession } from "@/lib/auth-server";
import {
  marketplaceResponse,
  serviceError,
  type MarketplaceResult,
} from "./response";

function apiOrigin(value: string | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    return (url.protocol === "https:" || (local && url.protocol === "http:")) &&
      (value === url.origin || value === `${url.origin}/`)
      ? url.origin
      : undefined;
  } catch {
    return undefined;
  }
}

export function publicUploadOrigin() {
  return apiOrigin(process.env.NEXT_PUBLIC_API_URL);
}

export async function marketplaceRequest<T>(
  path: `/api/${string}`,
  {
    token,
    method,
    payload,
  }: {
    token?: string;
    method?: "POST" | "PATCH" | "DELETE";
    payload?: object;
  } = {},
): Promise<MarketplaceResult<T>> {
  const origin =
    apiOrigin(process.env.GEARPORT_API_URL) ?? publicUploadOrigin();
  if (!origin) return serviceError();
  const requestHeaders = new Headers({ Accept: "application/json" });
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  if (payload) requestHeaders.set("Content-Type", "application/json");

  try {
    const response = await fetch(`${origin}${path}`, {
      method,
      body: payload ? JSON.stringify(payload) : undefined,
      headers: requestHeaders,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    return await marketplaceResponse<T>(response);
  } catch {
    return serviceError();
  }
}

const readMarketplaceToken = cache(async () => {
  const auth = await getAuth();
  if (!auth) return undefined;
  const { token } = await auth.api.getToken({ headers: await headers() });
  return token;
});

export async function privateMarketplaceRequest<T>(
  path: `/api/${string}`,
  options?: { method: "POST" | "PATCH" | "DELETE"; payload?: object },
): Promise<MarketplaceResult<T>> {
  if (!(await readSession())) {
    return {
      ok: false,
      error: {
        status: 401,
        code: "UNAUTHENTICATED",
        message: "Log in to continue.",
        details: [],
      },
    };
  }
  try {
    const token = await readMarketplaceToken();
    if (token) return marketplaceRequest<T>(path, { ...options, token });
  } catch {
    return serviceError("We couldn’t verify your session. Try again.");
  }
  return serviceError("We couldn’t verify your session. Try again.");
}
