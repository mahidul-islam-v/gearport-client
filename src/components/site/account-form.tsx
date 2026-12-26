"use client";

import { ArrowRight } from "lucide-react";
import { type FormEvent, useState, useSyncExternalStore } from "react";

import { rememberAccountNotice } from "@/components/site/account-notice";
import { authClient } from "@/lib/auth-client";
import {
  isProfilePhoto,
  isRegistrationPassword,
  passwordHelp,
} from "@/lib/identity";
import { accountHref } from "@/lib/return-path";

type Mode = "login" | "register";
const subscribe = () => () => undefined;

function authMessage(code?: string, status?: number) {
  if (status === 429) return "Too many attempts. Try again in a moment.";
  switch (code) {
    case "INVALID_EMAIL_OR_PASSWORD":
    case "INVALID_PASSWORD":
      return "The email or password is incorrect.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account already uses this email. Log in or use another email.";
    case "INVALID_EMAIL":
      return "Enter a valid email address.";
    case "INVALID_REGISTRATION_PASSWORD":
    case "PASSWORD_TOO_SHORT":
      return passwordHelp;
    default:
      return "We could not complete your request. Try again.";
  }
}

export function AccountForm({
  mode,
  returnTo,
  google,
  oauthError,
}: {
  mode: Mode;
  returnTo: string;
  google: boolean;
  oauthError: boolean;
}) {
  const login = mode === "login";
  const destination = returnTo || "/dashboard";
  // Enable submit only when React can handle the credential form.
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [error, setError] = useState(
    oauthError
      ? "Google sign-in could not finish. Try again or use email."
      : "",
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const name = String(values.get("name") ?? "").trim();
    const image = String(values.get("image") ?? "").trim();
    if (
      !login &&
      (!name || !isProfilePhoto(image) || !isRegistrationPassword(password))
    ) {
      setError(
        !name
          ? "Enter your full name."
          : !isProfilePhoto(image)
            ? "Enter a valid profile photo URL."
            : passwordHelp,
      );
      return;
    }

    setError("");
    setBusy("email");
    try {
      const result = login
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name, image });
      if (result.data?.user) {
        rememberAccountNotice(mode);
        window.location.replace(destination);
        return;
      }
      setError(authMessage(result.error?.code, result.error?.status));
    } catch {
      setError("We could not reach GearPort. Try again.");
    }
    setBusy(null);
  }

  async function continueWithGoogle() {
    if (busy || !google) return;
    setBusy("google");
    setError("");
    const failure = new URL(
      accountHref(mode, returnTo),
      window.location.origin,
    );
    failure.searchParams.set("oauthError", "1");
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: destination,
        errorCallbackURL: failure.href,
        disableRedirect: true,
      });
      if (result.data?.url) {
        rememberAccountNotice(mode);
        window.location.assign(result.data.url);
        return;
      }
    } catch {
      // The same message covers provider and connection errors.
    }
    setError("Google sign-in could not start. Try again or use email.");
    setBusy(null);
  }

  return (
    <div className="account-controls">
      {google ? (
        <>
          <button
            className="button button-secondary account-google"
            type="button"
            onClick={continueWithGoogle}
            disabled={Boolean(busy)}
          >
            {busy === "google" ? "Opening Google…" : "Continue with Google"}
          </button>
          <p className="account-divider">or use email</p>
        </>
      ) : null}
      <form
        method="post"
        onSubmit={submit}
        className="account-form"
        aria-busy={Boolean(busy)}
      >
        {!login ? (
          <>
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              autoComplete="name"
              placeholder="Your name"
              required
              maxLength={100}
            />
            <label htmlFor="image">Profile photo</label>
            <input
              id="image"
              name="image"
              type="url"
              autoComplete="photo"
              placeholder="Paste an image link"
              required
              maxLength={2048}
            />
          </>
        ) : null}
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={login ? "current-password" : "new-password"}
          aria-describedby={login ? undefined : "password-help"}
          required
          maxLength={128}
        />
        {!login ? <p id="password-help">{passwordHelp}</p> : null}
        <div className="account-feedback" aria-live="polite">
          {error ? <p className="field-error">{error}</p> : null}
        </div>
        <button
          className="button button-primary"
          type="submit"
          disabled={!hydrated || Boolean(busy)}
        >
          {busy === "email"
            ? login
              ? "Logging in…"
              : "Creating account…"
            : login
              ? "Log in"
              : "Create account"}
          <ArrowRight aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
