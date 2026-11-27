import { notFound } from "next/navigation";
import { courseService } from "@/features/course/services";
import type {
  CourseModuleWithLessons,
  CourseReview,
  Enrollment,
} from "@/types/course";
import CourseDetailClient from "./CourseDetailClient";

interface PageProps {
  params: Promise<{ id: string }>;
}

/**
 * Fetch lessons for all modules concurrently.
 * If one module's lessons fail, the remaining modules still load.
 */
async function fetchModulesWithLessons(
  courseId: string,
): Promise<CourseModuleWithLessons[]> {
  try {
    const modules = await courseService.listCourseModules(courseId);

    if (!modules?.length) {
      return [];
    }

    return await Promise.all(
      modules.map(async (module) => {
        try {
          const lessons = await courseService.listLessons(courseId, module.id);

          return {
            ...module,
            lessons: lessons ?? [],
          };
        } catch (error) {
          console.error(
            `Failed to fetch lessons for module ${module.id}:`,
            error,
          );

          return {
            ...module,
            lessons: [],
          };
        }
      }),
    );
  } catch (error) {
    console.error("Failed to fetch course modules:", error);
    return [];
  }
}

export default async function CourseDetailPage({ params }: PageProps) {
  const { id } = await params;

  // Fetch independent resources concurrently.
  const [courseResult, modulesResult, reviewsResult, materialsResult] =
    await Promise.allSettled([
      courseService.getCourse(id),
      fetchModulesWithLessons(id),
      courseService.listCourseReviews(id),
      courseService.listCourseMaterials(id),
    ]);

  // A course is the essential resource.
  if (courseResult.status === "rejected" || !courseResult.value) {
    notFound();
  }

  const courseData = courseResult.value;

  // Modules and lessons
  const modules: CourseModuleWithLessons[] =
    modulesResult.status === "fulfilled" ? modulesResult.value : [];

  // Reviews
  const reviewsData: (CourseReview & {
    user_name?: string;
  })[] =
    reviewsResult.status === "fulfilled" && reviewsResult.value
      ? (reviewsResult.value as (CourseReview & {
          user_name?: string;
        })[])
      : [];

  // Materials
  const materialsData =
    materialsResult.status === "fulfilled" && materialsResult.value
      ? materialsResult.value
      : [];

  // Enrollment is fetched client-side because authentication
  // context is not available in this server component.
  const enrollmentData: Enrollment | null = null;

  return (
    <CourseDetailClient
      initialCourse={courseData}
      initialModules={modules}
      initialReviews={reviewsData}
      initialMaterials={materialsData}
      initialEnrollment={enrollmentData}
    />
  );
}
