/**
 * Decorative AI cover art for course cards.
 *
 * There is no cover-URL endpoint and the Course type has no thumbnail_url,
 * so uploaded course covers cannot be displayed yet. Until that endpoint
 * exists, cards use one of the AI-generated covers shipped as static
 * assets under public/images/course-covers/ — decorative art only, never
 * presented as the course's own content or as a photo of a real class.
 *
 * Selection is deterministic: keyword matching on the course title and
 * description first, then the Skills stage as a fallback. When neither
 * matches, this returns null and the card keeps its deterministic tint
 * placeholder. A real uploaded cover (thumbnailUrl prop) always wins
 * over the AI cover.
 */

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
