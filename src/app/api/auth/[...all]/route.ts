import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/lib/auth-server";

export const runtime = "nodejs";

async function handle(request: Request) {
  try {
    const auth = await getAuth();
    if (auth) {
      const handlers = toNextJsHandler(auth);
      const response = await (request.method === "GET"
        ? handlers.GET(request)
        : handlers.POST(request));
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    if (
      request.method === "GET" &&
      new URL(request.url).pathname === "/api/auth/get-session"
    ) {
      return Response.json(null, { headers: { "Cache-Control": "no-store" } });
    }
  } catch {
    // Keep configuration and database details out of HTTP responses.
  }
  return Response.json(
    {
      code: "AUTH_UNAVAILABLE",
      message: "Sign-in services are temporarily unavailable.",
    },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}

export { handle as GET, handle as POST };
