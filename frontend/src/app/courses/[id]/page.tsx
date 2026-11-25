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

export default async function CourseDetailPage({ params }: PageProps) {
  const { id } = await params;

  // Fetch all data server-side
  const [course, modulesRes, reviews, materials] = await Promise.allSettled([
    courseService.getCourse(id),
    courseService.listCourseModules(id),
    courseService.listCourseReviews(id),
    courseService.listCourseMaterials(id),
  ]);

  // Handle course not found
  if (course.status === "rejected" || !course.value) {
    notFound();
  }

  const courseData = course.value;

  // Build modules with lessons
  let modules: CourseModuleWithLessons[] = [];
  if (modulesRes.status === "fulfilled" && modulesRes.value) {
    modules = await Promise.all(
      modulesRes.value.map(async (m) => {
        const lessons = await courseService.listLessons(id, m.id).catch(() => []);
        return { ...m, lessons };
      })
    );
  }

  // Extract reviews
  const reviewsData = reviews.status === "fulfilled" ? (reviews.value as (CourseReview & { user_name?: string })[]) : [];

  // Extract materials
  const materialsData = materials.status === "fulfilled" ? materials.value : [];

  // Enrollment cannot be fetched server-side without auth context
  // It will be fetched client-side in the Client Component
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