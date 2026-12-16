/**
 * Course cover art: uploaded covers first, decorative AI covers second.
 *
 * When an educator uploaded a cover, the API returns thumbnail_url
 * (the authorized GET /api/v1/courses/:id/cover endpoint path) and that
 * image always wins. Courses without an uploaded cover use one of the
 * AI-generated covers shipped as static assets under
 * public/images/course-covers/ — decorative art only, never presented
 * as the course's own content or as a photo of a real class.
 *
 * AI selection is deterministic: keyword matching on the course title
 * and description first, then the Skills stage as a fallback. When
 * neither matches, getCourseCoverImage returns null and the card keeps
 * its deterministic tint placeholder.
 */

/**
 * Resolve a backend thumbnail_url to a fetchable URL. The API returns a
 * path ("/api/v1/courses/<id>/cover?v=<checksum-prefix>"); the frontend
 * API base already ends in /api/v1, so the prefix is swapped for it.
 * Absolute URLs pass through untouched; empty input returns null so
 * callers fall through to the AI cover.
 */
export function resolveCourseCoverUrl(
  thumbnailUrl: string | null | undefined,
  apiUrl: string,
): string | null {
  if (!thumbnailUrl) return null;
  if (/^https?:\/\//i.test(thumbnailUrl)) return thumbnailUrl;
  const base = apiUrl.replace(/\/+$/, "");
  if (thumbnailUrl.startsWith("/api/v1/")) {
    return `${base}${thumbnailUrl.slice("/api/v1".length)}`;
  }
  if (thumbnailUrl.startsWith("/")) return `${base}${thumbnailUrl}`;
  return `${base}/${thumbnailUrl}`;
}

/**
 * The endpoint path (relative to the API base) for an authenticated
 * cover fetch — unpublished covers need the Bearer token, which an
 * <img> cannot send, so those are fetched as a blob instead.
 */
export function courseCoverEndpoint(
  thumbnailUrl: string | null | undefined,
): string | null {
  if (!thumbnailUrl) return null;
  if (thumbnailUrl.startsWith("/api/v1/")) {
    return thumbnailUrl.slice("/api/v1".length);
  }
  return thumbnailUrl.startsWith("/") ? thumbnailUrl : `/${thumbnailUrl}`;
}

export const COURSE_COVER_IMAGES = {
  kidsPlayfulLearning: "/images/course-covers/kids-playful-learning.jpg",
  scienceMathCoding: "/images/course-covers/science-math-coding.jpg",
  artsMusicReading: "/images/course-covers/arts-music-reading.jpg",
  businessEntrepreneurship:
    "/images/course-covers/business-entrepreneurship.jpg",
} as const;

/** Minimal shape getCourseCoverImage needs — a full Course is not required. */
export interface CourseCoverSubject {
  title?: string | null;
  short_description?: string | null;
  description?: string | null;
  skills_stage?: string | null;
}

const KEYWORD_COVERS: {
  keywords: string[];
  image: string;
}[] = [
  {
    // Business & entrepreneurship (young adults).
    keywords: [
      "business",
      "entrepreneur",
      "startup",
      "marketing",
      "management",
      "leadership",
      "finance",
      "accounting",
    ],
    image: COURSE_COVER_IMAGES.businessEntrepreneurship,
  },
  {
    // Coding & technology.
    keywords: [
      "code",
      "coding",
      "program",
      "software",
      "developer",
      "robot",
      "ai",
      "data science",
      "computer",
    ],
    image: COURSE_COVER_IMAGES.scienceMathCoding,
  },
  {
    // Science & mathematics.
    keywords: [
      "math",
      "science",
      "physics",
      "chemistry",
      "biology",
      "astronomy",
      "geometry",
      "algebra",
    ],
    image: COURSE_COVER_IMAGES.scienceMathCoding,
  },
  {
    // Creative arts & music.
    keywords: [
      "art",
      "music",
      "paint",
      "draw",
      "guitar",
      "song",
      "dance",
      "creative",
      "design",
      "craft",
    ],
    image: COURSE_COVER_IMAGES.artsMusicReading,
  },
  {
    // Languages & reading.
    keywords: [
      "language",
      "english",
      "amharic",
      "oromo",
      "tigrinya",
      "arabic",
      "read",
      "story",
      "writing",
      "literature",
    ],
    image: COURSE_COVER_IMAGES.artsMusicReading,
  },
];

/** Stage fallback when no keyword matches: the stage IS the age range. */
const STAGE_COVERS: Record<string, string> = {
  "stage-1": COURSE_COVER_IMAGES.kidsPlayfulLearning,
  "stage-2": COURSE_COVER_IMAGES.scienceMathCoding,
  "stage-3": COURSE_COVER_IMAGES.artsMusicReading,
  "stage-4": COURSE_COVER_IMAGES.businessEntrepreneurship,
};

export function getCourseCoverImage(
  course: CourseCoverSubject,
): string | null {
  const haystack = [course.title, course.short_description, course.description]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  for (const { keywords, image } of KEYWORD_COVERS) {
    if (keywords.some((keyword) => haystack.includes(keyword))) {
      return image;
    }
  }

  if (course.skills_stage) {
    return STAGE_COVERS[course.skills_stage] ?? null;
  }

  return null;
}
