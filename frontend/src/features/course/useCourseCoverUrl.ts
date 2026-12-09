"use client";

import { useEffect, useState } from "react";
import { apiBlobRequest } from "@/lib/api";

/**
 * Resolves a course cover image to a displayable URL.
 *
 * Covers are private objects: the backend serves them through
 * GET /api/v1/courses/uploads/private/* which requires the Bearer token,
 * so they cannot be used as a plain <img src>. This hook fetches the
 * object as an authenticated blob and returns an object URL.
 *
 * Returns null when there is no cover, no explicit override was given,
 * the viewer is anonymous, or the backend denies access — callers render
 * their normal placeholder in that case.
 */
export function useCourseCoverUrl(
  storageKey: string | undefined | null,
  overrideUrl?: string | null,
): string | null {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);

  useEffect(() => {
    if (overrideUrl || !storageKey) {
      setCoverUrl(null);
      return;
    }
    if (typeof window === "undefined") return;
    if (!window.localStorage.getItem("adadinext_token")) return;

    let cancelled = false;
    let objectUrl: string | null = null;
    apiBlobRequest(`/courses/uploads/private/${storageKey}`)
      .then(({ blob }) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setCoverUrl(objectUrl);
      })
      .catch(() => {
        // No access or missing object — the caller's placeholder stays.
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [storageKey, overrideUrl]);

  return overrideUrl || coverUrl;
}
