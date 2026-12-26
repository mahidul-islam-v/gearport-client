"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import type { GearPortAuth } from "@/lib/auth-server";

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<GearPortAuth>()],
});
