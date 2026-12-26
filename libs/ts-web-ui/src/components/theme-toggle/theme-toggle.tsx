"use client";

import type { JSX } from "react/jsx-runtime";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

interface ThemeToggleProps {
  readonly className?: string;
}

// The `readStoredTheme` helper returns the saved theme, or null when storage is blocked.
function readStoredTheme(): string | null {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

// Nothing outside React changes the saved theme while the page is open, so there is nothing to subscribe to.
function subscribeNothing(): () => void {
  return (): void => {
    // Nothing to unsubscribe from.
  };
}

function ThemeToggle({
  className = "rounded-full bg-yellow-400 p-2 text-gray-900 transition-colors duration-200 hover:bg-yellow-300",
}: Readonly<ThemeToggleProps>): JSX.Element {
  // The saved theme is read after hydration. The server, and the first client render, both start from the dark icon.
  const storedTheme = useSyncExternalStore(subscribeNothing, readStoredTheme, () => null);
  // A toggle made in this session wins, so the theme still applies when storage is blocked.
  const [sessionTheme, setSessionTheme] = useState<string | null>(null);
  const isDark = (sessionTheme ?? storedTheme) !== "light";

  useEffect(() => {
    document.documentElement.classList.toggle("light-theme", !isDark);
  }, [isDark]);

  const toggleTheme = (): void => {
    const newTheme = isDark ? "light" : "dark";
    setSessionTheme(newTheme);
    try {
      localStorage.setItem("theme", newTheme);
    } catch {
      // Storage can be blocked; the theme still applies for this session.
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={className}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
    >
      {isDark ? <Sun size={24} /> : <Moon size={24} />}
    </button>
  );
}

export { ThemeToggle };
