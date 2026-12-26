import "server-only";

import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { jwt } from "better-auth/plugins/jwt";
import { MongoClient } from "mongodb";
import { headers } from "next/headers";
import { cache } from "react";

import { profileFields, profileUpdate } from "@/features/dashboard/profile";
import {
  isProfilePhoto,
  isRegistrationPassword,
  passwordHelp,
} from "@/lib/identity";

function authConfig() {
  const uri = process.env.MONGODB_URI?.trim();
  const name = process.env.MONGODB_DB?.trim() || "gearport";
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  const baseUrl = process.env.BETTER_AUTH_URL?.trim();
  if (
    !uri ||
    !/^mongodb(?:\+srv)?:\/\//.test(uri) ||
    !/^[\w-]{1,63}$/.test(name) ||
    !secret ||
    secret.length < 32 ||
    !baseUrl
  )
    return null;
  try {
    const url = new URL(baseUrl);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (
      (url.protocol !== "https:" && !(url.protocol === "http:" && loopback)) ||
      (baseUrl !== url.origin && baseUrl !== `${url.origin}/`)
    )
      return null;
    return { uri, name, secret, origin: url.origin };
  } catch {
    return null;
  }
}

function googleProvider() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

export function accountAvailability() {
  const enabled = Boolean(authConfig());
  return { enabled, google: enabled && Boolean(googleProvider()) };
}

function initializeAuth({
  uri,
  name,
  origin,
  secret,
}: NonNullable<ReturnType<typeof authConfig>>) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 3000,
    timeoutMS: 8000,
  });
  const db = client.db(name);
  const google = googleProvider();
  const auth = betterAuth({
    appName: "GearPort",
    baseURL: origin,
    secret,
    database: mongodbAdapter(db, { client }),
    logger: { disabled: true },
    user: {
      modelName: "users",
      changeEmail: { enabled: false },
      additionalFields: {
        role: {
          type: ["customer", "owner", "admin"],
          defaultValue: "customer",
          input: false,
        },
        phone: {
          type: "string",
          required: false,
          validator: { input: profileFields.phone },
        },
        address: {
          type: "string",
          required: false,
          validator: { input: profileFields.address },
        },
      },
    },
    account: { modelName: "accounts", accountLinking: { enabled: false } },
    session: { modelName: "sessions", cookieCache: { enabled: false } },
    verification: { modelName: "verifications" },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
      maxPasswordLength: 128,
    },
    socialProviders: google ? { google } : {},
    hooks: {
      before: createAuthMiddleware(async (context) => {
        if (context.path === "/update-user") {
          const update = profileUpdate.safeParse(context.body);
          if (!update.success) {
            throw new APIError("BAD_REQUEST", {
              code: "INVALID_PROFILE_UPDATE",
              message:
                "Update only your name, photo URL, phone number or address using valid values.",
            });
          }
          return { context: { body: update.data } };
        }
        if (context.path !== "/sign-up/email") return;
        if (
          typeof context.body?.name !== "string" ||
          !context.body.name.trim() ||
          context.body.name.trim().length > 100
        ) {
          throw new APIError("BAD_REQUEST", {
            code: "INVALID_NAME",
            message: "Enter a full name of up to 100 characters.",
          });
        }
        if (!isProfilePhoto(context.body.image)) {
          throw new APIError("BAD_REQUEST", {
            code: "INVALID_PROFILE_PHOTO",
            message: "Enter a valid profile photo URL.",
          });
        }
        if (!isRegistrationPassword(context.body.password)) {
          throw new APIError("BAD_REQUEST", {
            code: "INVALID_REGISTRATION_PASSWORD",
            message: passwordHelp,
          });
        }
        return {
          context: {
            body: { ...context.body, name: context.body.name.trim() },
          },
        };
      }),
    },
    plugins: [
      jwt({
        jwks: { keyPairConfig: { alg: "EdDSA", crv: "Ed25519" } },
        jwt: {
          issuer: origin,
          audience: "gearport-api",
          expirationTime: "5m",
          definePayload: ({ session }) => ({ sid: session.id }),
        },
        disableSettingJwtHeader: true,
      }),
    ],
  });

  let indexes: Promise<unknown> | undefined;
  return {
    auth,
    async ready() {
      // Wait for uniqueness before accepting new users, including concurrent sign-ups.
      indexes ??= Promise.all([
        db
          .collection("users")
          .createIndex(
            { email: 1 },
            { unique: true, name: "users_email_uidx" },
          ),
        db
          .collection("accounts")
          .createIndex({ providerId: 1, accountId: 1 }, { unique: true }),
        db
          .collection("sessions")
          .createIndex(
            { token: 1 },
            { unique: true, name: "sessions_token_uidx" },
          ),
      ]).catch((error: unknown) => {
        indexes = undefined;
        throw error;
      });
      await indexes;
      return auth;
    },
  };
}

export type GearPortAuth = ReturnType<typeof initializeAuth>["auth"];
let service: ReturnType<typeof initializeAuth> | undefined;

export async function getAuth() {
  const config = authConfig();
  if (!config) return null;
  service ??= initializeAuth(config);
  return service.ready();
}

export const readSession = cache(async () => {
  const requestHeaders = await headers();
  if (!requestHeaders.has("cookie")) return null;
  try {
    const auth = await getAuth();
    return (await auth?.api.getSession({ headers: requestHeaders })) ?? null;
  } catch {
    return null;
  }
});
