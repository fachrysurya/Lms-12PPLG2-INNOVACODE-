"use client";

import { useSyncExternalStore } from "react";
import Icon from "./Icon";

export type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "educlass-theme";
const THEME_EVENT = "educlass-theme-change";

function getThemeFromDom(): ThemeMode {
  if (typeof document === "undefined") {
    return "light";
  }

  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribeTheme(callback: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY) {
      const next: ThemeMode = event.newValue === "dark" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      document.documentElement.style.colorScheme = next;
      callback();
    }
  };

  window.addEventListener(THEME_EVENT, callback);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(THEME_EVENT, callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function subscribeMounted() {
  return () => {};
}

type ThemeToggleProps = {
  className?: string;
  compactOnMobile?: boolean;
};

export default function ThemeToggle({
  className,
  compactOnMobile = false,
}: ThemeToggleProps) {
  const mounted = useSyncExternalStore(
    subscribeMounted,
    () => true,
    () => false
  );

  const theme = useSyncExternalStore<ThemeMode>(
    subscribeTheme,
    getThemeFromDom,
    () => "light"
  );

  const isDark = mounted && theme === "dark";

  function handleToggle() {
    const nextTheme: ThemeMode = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = nextTheme;
    document.documentElement.style.colorScheme = nextTheme;

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }

    window.dispatchEvent(new Event(THEME_EVENT));
  }

  const label = isDark ? "Mode Terang" : "Mode Gelap";

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={[
        "theme-toggle-btn",
        compactOnMobile ? "theme-toggle-compact" : "",
        className || "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={
        mounted
          ? isDark
            ? "Beralih ke mode terang"
            : "Beralih ke mode gelap"
          : "Ubah tema tampilan"
      }
      title={
        mounted
          ? isDark
            ? "Beralih ke mode terang"
            : "Beralih ke mode gelap"
          : "Ubah tema tampilan"
      }
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        <Icon name={isDark ? "sun" : "moon"} />
      </span>
      <span className="theme-toggle-text">{mounted ? label : "Tema"}</span>
    </button>
  );
}
