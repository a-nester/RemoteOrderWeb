import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router-dom";

export const HIGHLIGHT_ROW_CLASS =
  "bg-green-100 dark:bg-green-900/40 transition-colors duration-1000";

export const HIGHLIGHT_CARD_CLASS =
  "bg-green-100 dark:bg-green-900/40 ring-2 ring-green-400/70 dark:ring-green-500/60 transition-colors duration-1000";

export interface UseListHighlightOptions {
  /** Whether the list data has finished loading and rows are rendered. Defaults to true. */
  ready?: boolean;
  /** Duration in ms to keep the row highlighted after scrolling to it. Defaults to 3000. */
  durationMs?: number;
  /** Optional custom sessionStorage key suffix for browser Back (POP) restoration. Defaults to location.pathname. */
  storageKey?: string;
}

const STORAGE_PREFIX = "list_last_opened:";

function getStorageKey(key: string): string {
  return `${STORAGE_PREFIX}${key}`;
}

function extractHighlightFromState(state: unknown): string | null {
  if (!state || typeof state !== "object") return null;
  const value = (state as Record<string, unknown>).highlight;
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  return null;
}

function findVisibleHighlightedElement(id: string): HTMLElement | null {
  const escaped =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(id)
      : id.replace(/["\\]/g, "\\$&");

  const candidates = document.querySelectorAll<HTMLElement>(
    `[data-highlight-id="${escaped}"]`,
  );

  for (const el of candidates) {
    if (el.getClientRects().length > 0) {
      return el;
    }
  }

  return document.getElementById(`row-${id}`);
}

export function buildHighlightState(
  id?: string | null,
): { highlight: string } | undefined {
  return id ? { highlight: String(id) } : undefined;
}

/**
 * Unified hook for scrolling to and temporarily highlighting a list item when
 * returning from a detail/edit page (via Back arrow or browser Back) or after
 * closing/saving a modal or inline form.
 */
export function useListHighlight(options: UseListHighlightOptions = {}) {
  const { ready = true, durationMs = 3000, storageKey } = options;

  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();

  const resolvedStorageKey = getStorageKey(storageKey || location.pathname);
  const incomingStateHighlight = extractHighlightFromState(location.state);

  const [highlightId, setHighlightId] = useState<string | null>(() => {
    if (incomingStateHighlight) {
      return incomingStateHighlight;
    }

    if (navigationType === "POP") {
      try {
        const remembered = sessionStorage.getItem(resolvedStorageKey);
        if (remembered) {
          sessionStorage.removeItem(resolvedStorageKey);
          return remembered;
        }
      } catch {
        // Ignore storage errors (e.g. private browsing)
      }
    } else {
      try {
        sessionStorage.removeItem(resolvedStorageKey);
      } catch {
        // Ignore storage errors
      }
    }

    return null;
  });

  // Counter to allow re-triggering the same ID (e.g. opening & closing the same modal twice)
  const [highlightSeq, setHighlightSeq] = useState(0);
  const [prevLocationKey, setPrevLocationKey] = useState(location.key);
  const scrolledKeyRef = useRef<string | null>(null);

  // Sync when navigating to the same mounted route with a new location.state.highlight
  if (location.key !== prevLocationKey) {
    setPrevLocationKey(location.key);
    if (incomingStateHighlight) {
      setHighlightId(incomingStateHighlight);
      setHighlightSeq((seq) => seq + 1);
    }
  }

  // Strip `highlight` from history state & sessionStorage once received
  useEffect(() => {
    if (!incomingStateHighlight) return;

    try {
      sessionStorage.removeItem(resolvedStorageKey);
    } catch {
      // Ignore storage errors
    }

    const state = location.state as Record<string, unknown> | null;
    const restState = state ? { ...state } : {};
    delete restState.highlight;
    const nextState = Object.keys(restState).length > 0 ? restState : null;

    navigate(`${location.pathname}${location.search}${location.hash}`, {
      replace: true,
      state: nextState,
    });
  }, [
    incomingStateHighlight,
    location.pathname,
    location.search,
    location.hash,
    location.state,
    navigate,
    resolvedStorageKey,
  ]);

  // Scroll to the visible element once the list is ready and then fade out highlight
  useEffect(() => {
    if (!highlightId || !ready) return;

    const currentRunKey = `${highlightId}:${highlightSeq}`;
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;
    let clearTimer: ReturnType<typeof setTimeout> | undefined;

    const rafId = window.requestAnimationFrame(() => {
      scrollTimer = setTimeout(() => {
        const el = findVisibleHighlightedElement(highlightId);
        if (el) {
          if (scrolledKeyRef.current !== currentRunKey) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            scrolledKeyRef.current = currentRunKey;
          }
          clearTimer = setTimeout(() => {
            setHighlightId((current) =>
              current === highlightId ? null : current,
            );
          }, durationMs);
        } else {
          // Element is not rendered (e.g. excluded by active filter or deleted)
          clearTimer = setTimeout(() => {
            setHighlightId((current) =>
              current === highlightId ? null : current,
            );
          }, 400);
        }
      }, 100);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (scrollTimer !== undefined) clearTimeout(scrollTimer);
      if (clearTimer !== undefined) clearTimeout(clearTimer);
    };
  }, [highlightId, highlightSeq, ready, durationMs]);

  const rememberItem = useCallback(
    (id?: string | null) => {
      if (!id) return;
      try {
        sessionStorage.setItem(resolvedStorageKey, String(id));
      } catch {
        // Ignore storage errors
      }
    },
    [resolvedStorageKey],
  );

  const triggerHighlight = useCallback((id?: string | null) => {
    if (!id) return;
    setHighlightId(String(id));
    setHighlightSeq((seq) => seq + 1);
  }, []);

  const isHighlighted = useCallback(
    (id?: string | null) => Boolean(id && highlightId === String(id)),
    [highlightId],
  );

  const getHighlightProps = useCallback((id?: string | null) => {
    if (!id) return {};
    return {
      "data-highlight-id": String(id),
    };
  }, []);

  return {
    highlightId,
    isHighlighted,
    getHighlightProps,
    rememberItem,
    triggerHighlight,
  };
}
