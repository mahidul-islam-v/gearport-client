"use client";

import { X } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

const key = "gearport-account-notice-v1";
const noticeEvent = "gearport:account-notice";
const messages = {
  login: "You’re logged in",
  register: "Your account is ready",
  role: "Your role changed. You’re now in your new workspace. Your existing listings and rentals keep their current status.",
};

export function rememberAccountNotice(mode: keyof typeof messages) {
  try {
    sessionStorage.setItem(key, mode);
  } catch {
    // Authentication works when browser storage is unavailable.
  }
}

function dismiss() {
  try {
    sessionStorage.removeItem(key);
    window.dispatchEvent(new Event(noticeEvent));
  } catch {
    // Browser storage is optional for success feedback.
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(noticeEvent, listener);
  return () => window.removeEventListener(noticeEvent, listener);
}

function snapshot() {
  try {
    const mode = sessionStorage.getItem(key);
    return mode === "login" || mode === "register" || mode === "role"
      ? messages[mode]
      : "";
  } catch {
    return "";
  }
}

export function AccountNotice() {
  const message = useSyncExternalStore(subscribe, snapshot, () => "");
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(dismiss, 6000);
    return () => window.clearTimeout(timer);
  }, [message]);

  return message ? (
    <div className="account-notice">
      <span role="status">{message}</span>
      <button
        className="icon-button"
        type="button"
        onClick={dismiss}
        aria-label="Dismiss message"
      >
        <X aria-hidden="true" />
      </button>
    </div>
  ) : null;
}
