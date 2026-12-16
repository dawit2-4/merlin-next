"use client";

import { useEffect, useState } from "react";

import { ENV } from "@/config/env";
import { apiBlobRequest } from "@/lib/api";
import {
  courseCoverEndpoint,
  getCourseCoverImage,
  resolveCourseCoverUrl,
  type CourseCoverSubject,
} from "./courseCoverImages";

export interface CourseCoverSource extends CourseCoverSubject {
  /** Backend cover endpoint path; absent when no cover was uploaded. */
  thumbnail_url?: string | null;
  status?: string | null;
}

export interface CourseCover {
  /**
   * Image source to render, following the fallback chain: uploaded
   * cover → AI cover art → null (the caller shows its tint
   * placeholder). A source that fails to load drops to the next step
   * via onCoverError.
   */
  coverSrc: string | null;
  /** True when coverSrc is the educator's uploaded cover. */
  isUploadedCover: boolean;
  /** Wire to the image's onError: advances the fallback chain. */
  onCoverError: () => void;
}

/**
 * Resolve the cover image for a course.
 *
 * A published course's cover is public, so it is used as a plain image
 * URL. An unpublished course's cover requires authorization (owner,
 * platform admin, institution representative) and the auth token lives
 * in localStorage, which an <img> cannot send — so it is fetched as a
 * blob with the Bearer token and shown via an object URL. If that
 * fetch is refused (e.g. a preview viewer whose regular token is not
 * admitted), it retries once with the dedicated platform-admin token,
 * mirroring the preview page's getCourse retry. Any failure falls
 * through to the AI cover, then the caller's tint placeholder.
 *
 * Pass { fallbackToAiCover: false } where only the real uploaded
 * cover should show (educator manage/edit), never decorative art.
 */
export function useCourseCover(
  course: CourseCoverSource,
  options?: { fallbackToAiCover?: boolean },
): CourseCover {
  const fallbackToAiCover = options?.fallbackToAiCover ?? true;
  const thumbnailUrl = course.thumbnail_url ?? null;
  const isPublished = course.status === "published";

  // Object URL for an unpublished cover fetched with auth; null while
  // loading or after a failed fetch.
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [uploadedFailed, setUploadedFailed] = useState(false);
  const [aiFailed, setAiFailed] = useState(false);

  // A different course/cover resets the fallback chain.
  useEffect(() => {
    setUploadedFailed(false);
    setAiFailed(false);
  }, [thumbnailUrl]);

  useEffect(() => {
    setBlobUrl(null);
    if (!thumbnailUrl || isPublished) return;
    const endpoint = courseCoverEndpoint(thumbnailUrl);
    if (!endpoint) return;

    let cancelled = false;
    let objectUrl: string | null = null;

    const fetchCover = async () => {
      try {
        const { blob } = await apiBlobRequest(endpoint, { method: "GET" });
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      } catch {
        // The regular token may not be admitted (e.g. a platform admin
        // previewing while signed in as a learner). Retry once with
        // the dedicated admin token before giving up to the fallback.
        const adminToken =
          typeof window !== "undefined"
            ? localStorage.getItem("adadinext_admin_token")
            : null;
        const userToken =
          typeof window !== "undefined"
            ? localStorage.getItem("adadinext_token")
            : null;
        if (!adminToken || adminToken === userToken) {
          if (!cancelled) setUploadedFailed(true);
          return;
        }
        try {
          const { blob } = await apiBlobRequest(endpoint, {
            method: "GET",
            headers: { Authorization: `Bearer ${adminToken}` },
          });
          if (cancelled) return;
          objectUrl = URL.createObjectURL(blob);
          setBlobUrl(objectUrl);
        } catch {
          if (!cancelled) setUploadedFailed(true);
        }
      }
    };

    void fetchCover();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [thumbnailUrl, isPublished]);

  const uploadedSrc =
    thumbnailUrl && !uploadedFailed
      ? isPublished
        ? resolveCourseCoverUrl(thumbnailUrl, ENV.API_URL)
        : blobUrl
      : null;

  const aiSrc =
    fallbackToAiCover && !aiFailed ? getCourseCoverImage(course) : null;

  const coverSrc = uploadedSrc ?? aiSrc;
  const isUploadedCover = coverSrc !== null && coverSrc === uploadedSrc;

  const onCoverError = () => {
    if (isUploadedCover) {
      setUploadedFailed(true);
    } else {
      setAiFailed(true);
    }
  };

  return { coverSrc, isUploadedCover, onCoverError };
}
