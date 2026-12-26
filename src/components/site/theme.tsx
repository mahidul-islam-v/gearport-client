"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

import { themeStorageKey as storageKey } from "@/lib/theme";
const themeEvent = "gearport-theme";
type Theme = "light" | "dark";

function readTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  function storageChanged(event: StorageEvent) {
    if (event.key !== storageKey && event.key !== null) return;
    document.documentElement.dataset.theme =
      event.newValue === "dark" ? "dark" : "light";
    onChange();
  }

  window.addEventListener(themeEvent, onChange);
  window.addEventListener("storage", storageChanged);
  return () => {
    window.removeEventListener(themeEvent, onChange);
    window.removeEventListener("storage", storageChanged);
  };
}

export function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const dark =
    useSyncExternalStore(subscribe, readTheme, () => "light") === "dark";
  const label = dark ? "Light mode" : "Dark mode";

  return (
    <button
      className={
        showLabel
          ? "button button-secondary theme-labelled"
          : "icon-button theme-icon"
      }
      type="button"
      aria-label={`Switch to ${label.toLowerCase()}`}
      title={label}
      onClick={() => {
        const next: Theme = readTheme() === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem(storageKey, next);
        } catch {
          // The in-page preference still works if storage is unavailable.
        }
        window.dispatchEvent(new Event(themeEvent));
      }}
    >
      <Moon aria-hidden="true" className="light-theme-icon" />
      <Sun aria-hidden="true" className="dark-theme-icon" />
      {showLabel ? (
        <span>
          <span className="light-theme-icon">Dark mode</span>
          <span className="dark-theme-icon">Light mode</span>
        </span>
      ) : null}
    </button>
  );
}
