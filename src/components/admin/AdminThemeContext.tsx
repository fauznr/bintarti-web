"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";

export type AdminTheme = "light" | "dark";

const STORAGE_KEY = "bintarti_admin_theme";

interface AdminThemeContextValue {
  theme: AdminTheme;
  isDark: boolean;
  setTheme: (next: AdminTheme) => void;
  toggleTheme: (event?: React.MouseEvent<HTMLElement>) => void;
}

const AdminThemeContext = createContext<AdminThemeContextValue>({
  theme: "light",
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function useAdminTheme() {
  return useContext(AdminThemeContext);
}

function syncRootAttributes(next: AdminTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.adminTheme = next;
  const wrapper = document.getElementById("bintarti-admin-root");
  if (wrapper) {
    wrapper.classList.toggle("admin-dark", next === "dark");
  }
}

export function AdminThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AdminTheme>("light");
  const [isFallbackTransitioning, setIsFallbackTransitioning] = useState(false);

  // Sync initial theme from localStorage / pre-hydration attribute on mount
  useEffect(() => {
    try {
      const preApplied = document.documentElement.dataset.adminTheme;
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const resolved: AdminTheme =
        saved === "dark" || saved === "light"
          ? saved
          : preApplied === "dark"
            ? "dark"
            : "light";
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setThemeState(resolved);
      syncRootAttributes(resolved);
    } catch {
      // ignore storage errors
    }

    return () => {
      // Clean up root attribute when navigating away from /admin
      delete document.documentElement.dataset.adminTheme;
      delete document.documentElement.dataset.themeTransition;
    };
  }, []);

  const persistTheme = useCallback((next: AdminTheme) => {
    setThemeState(next);
    syncRootAttributes(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(
    (event?: React.MouseEvent<HTMLElement>) => {
      const next: AdminTheme = theme === "dark" ? "light" : "dark";

      if (typeof window === "undefined" || typeof document === "undefined") {
        persistTheme(next);
        return;
      }

      const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const docWithVT = document as Document & {
        startViewTransition?: (callback: () => void) => {
          ready: Promise<void>;
          finished: Promise<void>;
        };
      };

      // Calculate circular wave origin from click coordinates (or top-right fallback)
      const rect = event?.currentTarget?.getBoundingClientRect();
      const x =
        event && typeof event.clientX === "number" && (event.clientX > 0 || event.clientY > 0)
          ? event.clientX
          : rect
            ? rect.left + rect.width / 2
            : window.innerWidth - 72;
      const y =
        event && typeof event.clientY === "number" && (event.clientX > 0 || event.clientY > 0)
          ? event.clientY
          : rect
            ? rect.top + rect.height / 2
            : 40;

      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      // Native View Transitions API: silky circular ripple wave radiating from the toggle button
      if (docWithVT.startViewTransition && !prefersReducedMotion) {
        const root = document.documentElement;
        root.dataset.themeTransition = next === "dark" ? "to-dark" : "to-light";

        const transition = docWithVT.startViewTransition(() => {
          flushSync(() => {
            setThemeState(next);
          });
          syncRootAttributes(next);
          try {
            window.localStorage.setItem(STORAGE_KEY, next);
          } catch {
            // ignore
          }
        });

        transition.ready
          .then(() => {
            root.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 560,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: "::view-transition-new(root)",
              }
            );
          })
          .catch(() => {
            // ignore aborted transitions
          });

        transition.finished
          .finally(() => {
            delete root.dataset.themeTransition;
          })
          .catch(() => {});

        return;
      }

      // Smooth CSS fallback for browsers without View Transitions API
      if (!prefersReducedMotion) {
        setIsFallbackTransitioning(true);
        window.setTimeout(() => setIsFallbackTransitioning(false), 480);
      }
      persistTheme(next);
    },
    [theme, persistTheme]
  );

  const isDark = theme === "dark";

  return (
    <AdminThemeContext.Provider value={{ theme, isDark, setTheme: persistTheme, toggleTheme }}>
      <div
        id="bintarti-admin-root"
        className={`neoxa-admin min-h-screen bg-[#F5F5F5] text-[#171717] antialiased selection:bg-black selection:text-white ${
          isDark ? "admin-dark" : ""
        } ${isFallbackTransitioning ? "admin-theme-morph" : ""}`}
      >
        {children}
      </div>
    </AdminThemeContext.Provider>
  );
}

interface AdminThemeToggleProps {
  variant?: "header" | "floating" | "sidebar" | "menu";
  collapsed?: boolean;
  onAfterToggle?: () => void;
}

export function AdminThemeToggle({
  variant = "header",
  collapsed = false,
  onAfterToggle,
}: AdminThemeToggleProps) {
  const { isDark, toggleTheme } = useAdminTheme();

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    toggleTheme(e);
    onAfterToggle?.();
  };

  if (variant === "menu") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="w-full px-3.5 py-2.5 text-left text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-between gap-2.5 cursor-pointer"
      >
        <span className="flex items-center gap-2.5">
          <span className="relative w-4 h-4 flex items-center justify-center">
            <Sun
              className={`w-4 h-4 text-amber-500 absolute transition-all duration-300 ${
                isDark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
              }`}
            />
            <Moon
              className={`w-4 h-4 text-[#171717] absolute transition-all duration-300 ${
                isDark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
              }`}
            />
          </span>
          <span>{isDark ? "Mode Terang" : "Mode Gelap"}</span>
        </span>
        <span
          className={`w-8 h-4.5 rounded-full p-0.5 transition-colors duration-300 flex items-center ${
            isDark ? "bg-indigo-500 justify-end" : "bg-neutral-200 justify-start"
          }`}
        >
          <span className="w-3.5 h-3.5 rounded-full bg-white shadow-xs block transition-transform duration-300" />
        </span>
      </button>
    );
  }

  if (variant === "sidebar") {
    return (
      <button
        type="button"
        onClick={handleClick}
        title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
        aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
        className={`w-full flex items-center ${
          collapsed ? "justify-center px-0" : "justify-between px-3.5"
        } h-11 rounded-xl text-sm font-medium transition-colors cursor-pointer text-gray-700 hover:bg-gray-100`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <span className="relative w-5 h-5 flex items-center justify-center shrink-0">
            <Sun
              className={`w-5 h-5 stroke-[1.75] text-amber-400 absolute transition-all duration-500 ease-out ${
                isDark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
              }`}
            />
            <Moon
              className={`w-5 h-5 stroke-[1.75] text-gray-500 absolute transition-all duration-500 ease-out ${
                isDark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
              }`}
            />
          </span>
          {!collapsed && (
            <span className="truncate">{isDark ? "Mode Terang" : "Mode Gelap"}</span>
          )}
        </span>
        {!collapsed && (
          <span
            className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-300 flex items-center shrink-0 ${
              isDark ? "bg-indigo-500/80 justify-end" : "bg-neutral-200 justify-start"
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white shadow-xs block" />
          </span>
        )}
      </button>
    );
  }

  if (variant === "floating") {
    return (
      <button
        type="button"
        onClick={handleClick}
        title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
        aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
        className="admin-theme-toggle-btn flex items-center gap-2 px-3.5 h-10 bg-white rounded-xl text-[#737373] hover:text-[#171717] border border-neutral-200 transition-all text-xs font-medium cursor-pointer"
      >
        <span className="relative w-4 h-4 flex items-center justify-center">
          <Sun
            className={`w-4 h-4 text-amber-400 absolute transition-all duration-500 ease-out ${
              isDark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
            }`}
          />
          <Moon
            className={`w-4 h-4 text-neutral-700 absolute transition-all duration-500 ease-out ${
              isDark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
            }`}
          />
        </span>
        <span>{isDark ? "Terang" : "Gelap"}</span>
      </button>
    );
  }

  // Default: Header Neoxa floating button (matches Notification Bell height & radius)
  return (
    <button
      type="button"
      onClick={handleClick}
      title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
      aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
      className="admin-theme-toggle-btn relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900 flex items-center justify-center transition-all cursor-pointer shrink-0 overflow-hidden group"
    >
      <span
        className={`absolute inset-0 transition-opacity duration-500 pointer-events-none ${
          isDark
            ? "bg-gradient-to-tr from-amber-400/12 via-transparent to-indigo-400/10 opacity-100"
            : "bg-gradient-to-tr from-indigo-500/8 via-transparent to-amber-400/8 opacity-0 group-hover:opacity-100"
        }`}
      />
      <Sun
        className={`w-5 h-5 stroke-[1.75] text-amber-400 absolute transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark
            ? "opacity-100 rotate-0 scale-100"
            : "opacity-0 -rotate-90 scale-50"
        }`}
      />
      <Moon
        className={`w-5 h-5 stroke-[1.75] text-gray-700 absolute transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark
            ? "opacity-0 rotate-90 scale-50"
            : "opacity-100 rotate-0 scale-100"
        }`}
      />
    </button>
  );
}
