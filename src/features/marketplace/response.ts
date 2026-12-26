export type MarketplaceError = {
  status: number;
  code: string;
  message: string;
  details: { field: string; message: string }[];
};

export type MarketplaceResult<T> =
  { ok: true; value: T } | { ok: false; error: MarketplaceError };

export function serviceError(
  message = "The equipment service is temporarily unavailable.",
): MarketplaceResult<never> {
  return {
    ok: false,
    error: { status: 503, code: "SERVICE_UNAVAILABLE", message, details: [] },
  };
}

export async function marketplaceResponse<T>(
  response: Response,
): Promise<MarketplaceResult<T>> {
  if (response.status === 204) return { ok: true, value: undefined as T };
  const body = await response.json();
  if (response.ok) return { ok: true, value: body as T };

  const error = body?.error;
  return {
    ok: false,
    error: {
      status: response.status,
      code: typeof error?.code === "string" ? error.code : "REQUEST_FAILED",
      message:
        typeof error?.message === "string"
          ? error.message
          : "The request could not be completed.",
      details: Array.isArray(error?.details)
        ? error.details.filter(
            (detail: { field?: unknown; message?: unknown } | null) =>
              typeof detail?.field === "string" &&
              typeof detail?.message === "string",
          )
        : [],
    },
  };
}
