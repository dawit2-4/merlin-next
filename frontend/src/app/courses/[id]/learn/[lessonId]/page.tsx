"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, ChevronLeft } from "lucide-react";
import { AuthProvider, useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { LessonPlayer } from "@/features/course/components/LessonPlayer";
import { LessonCurriculumSidebar } from "@/features/course/components/LessonCurriculumSidebar";
import { CourseCompletionCelebration } from "@/features/course/components/CourseCompletionCelebration";
import type { Course, Lesson, Enrollment, LessonMaterial, CourseMaterial, CourseModule, CourseModuleWithLessons, CourseCertificate } from "@/types/course";

interface CourseLearnPageProps {
  params: Promise<{ id: string; lessonId: string }>;
}

function CourseLearnPageContent({ params }: CourseLearnPageProps) {
  const router = useRouter();
  const { user } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModuleWithLessons[]>([]);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [lessonMaterials, setLessonMaterials] = useState<LessonMaterial[]>([]);
  const [courseMaterials, setCourseMaterials] = useState<CourseMaterial[]>([]);
  const [prevLessonId, setPrevLessonId] = useState<string | null>(null);
  const [nextLessonId, setNextLessonId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCompletion, setShowCompletion] = useState(false);
  const [certificate, setCertificate] = useState<CourseCertificate | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Get params
      const { id: cId, lessonId: lId } = await params;

      // Fetch course
      const courseData = await courseService.getCourse(cId);
      setCourse(courseData);

      // Fetch modules with lessons
      const modulesData = await courseService.listCourseModules(cId);
      const modulesWithLessons = await Promise.all(
        modulesData.map(async (module) => {
          const lessons = await courseService.listLessons(cId, module.id);
          return { ...module, lessons } as CourseModuleWithLessons;
        })
      );
      setModules(modulesWithLessons);

      // Find current lesson and get context
      let foundLesson: Lesson | null = null;
      let foundModule: CourseModule | null = null;
      let prevId: string | null = null;
      let nextId: string | null = null;

      for (let i = 0; i < modulesWithLessons.length; i++) {
        const mod = modulesWithLessons[i];
        const lessonIndex = mod.lessons?.findIndex((l) => l.id === lId) ?? -1;
        if (lessonIndex !== -1) {
          foundModule = mod;
          foundLesson = mod.lessons![lessonIndex];

          // Previous lesson
          if (lessonIndex > 0) {
            prevId = mod.lessons![lessonIndex - 1].id;
          } else if (i > 0) {
            // Last lesson of previous module
            const prevModule = modulesWithLessons[i - 1];
            if (prevModule.lessons && prevModule.lessons.length > 0) {
              prevId = prevModule.lessons[prevModule.lessons.length - 1].id;
            }
          }

          // Next lesson
          if (lessonIndex < (mod.lessons?.length ?? 0) - 1) {
            nextId = mod.lessons![lessonIndex + 1].id;
          } else if (i < modulesWithLessons.length - 1) {
            // First lesson of next module
            const nextModule = modulesWithLessons[i + 1];
            if (nextModule.lessons && nextModule.lessons.length > 0) {
              nextId = nextModule.lessons[0].id;
            }
          }
          break;
        }
      }

      if (!foundLesson) {
        throw new Error("Lesson not found");
      }

      // Set context
      setCurrentLesson(foundLesson);
      setPrevLessonId(prevId);
      setNextLessonId(nextId);

      // Get enrollment if user is logged in
      let enrollmentData: Enrollment | null = null;
      if (user) {
        try {
          const enrollments = await courseService.listEnrollments();
          enrollmentData = enrollments.find((e) => e.course_id === cId) || null;
          setEnrollment(enrollmentData);
        } catch {
          // Not enrolled, continue with preview access
        }
      }

      // Fetch lesson with enrollment for full content
      if (foundModule) {
        const enrollmentId = enrollmentData?.id;
        const fullLesson = await courseService.getLesson(cId, foundModule.id, lId, enrollmentId || undefined);
        setCurrentLesson(fullLesson);

        // Fetch materials
        try {
          const [lessonMats, courseMats] = await Promise.all([
            courseService.listLessonMaterials(cId, foundModule.id, lId),
            courseService.listCourseMaterials(cId),
          ]);
          setLessonMaterials(lessonMats);
          setCourseMaterials(courseMats);
        } catch {
          // Materials optional
        }

        // Fetch progress if enrolled
        if (enrollmentData) {
          try {
            const progressData = await courseService.getCourseProgress(enrollmentData.id);
            setCompletedLessonIds(progressData.completedLessonIds);

            // Check if course is complete
            if (progressData.percentage === 100 && !certificate) {
              try {
                const cert = await courseService.getCertificate(enrollmentData.id);
                setCertificate(cert);
                setShowCompletion(true);
              } catch {
                // Certificate not yet issued
              }
            }
          } catch {
            // Progress optional
          }
        }
      }
    } catch (err) {
      console.error("Failed to load lesson:", err);
      setError(err instanceof Error ? err.message : "Failed to load lesson");
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLessonClick = useCallback((lessonId: string) => {
    if (course) {
      router.push(`/courses/${course.id}/learn/${lessonId}`);
    }
  }, [router, course]);

  const handlePrevClick = useCallback(() => {
    if (prevLessonId && course) {
      router.push(`/courses/${course.id}/learn/${prevLessonId}`);
    }
  }, [router, course, prevLessonId]);

  const handleNextClick = useCallback(() => {
    if (nextLessonId && course) {
      router.push(`/courses/${course.id}/learn/${nextLessonId}`);
    }
  }, [router, course, nextLessonId]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const handleToggleComplete = useCallback(async (completed: boolean) => {
    if (!enrollment || !currentLesson) return;

    try {
      await courseService.updateLessonProgress(enrollment.id, currentLesson.id, completed);

      if (completed) {
        setCompletedLessonIds((prev) => [...prev, currentLesson.id]);

        // Check if course is now complete
        const progressData = await courseService.getCourseProgress(enrollment.id);
        if (progressData.percentage === 100) {
          try {
            const cert = await courseService.issueCertificate(enrollment.id);
            setCertificate(cert);
            setShowCompletion(true);
          } catch {
            // Certificate might already exist
            const cert = await courseService.getCertificate(enrollment.id);
            setCertificate(cert);
            setShowCompletion(true);
          }
        }
      } else {
        setCompletedLessonIds((prev) => prev.filter((id) => id !== currentLesson.id));
      }
    } catch (err) {
      console.error("Failed to update progress:", err);
      // Revert optimistic update on error
      if (completed) {
        setCompletedLessonIds((prev) => prev.filter((id) => id !== currentLesson.id));
      } else {
        setCompletedLessonIds((prev) => [...prev, currentLesson.id]);
      }
    }
  }, [enrollment, currentLesson]);

  const canAccessLesson = useCallback((lesson: Lesson) => {
    if (!user) {
      // Non-logged in users can only access preview lessons
      return lesson.is_preview;
    }
    if (course?.access_type === "free") {
      // Free course - enrolled users can access all, non-enrolled can preview
      return enrollment ? true : lesson.is_preview;
    }
    // Premium course - enrolled users can navigate (backend checks entitlement), non-enrolled can only preview
    return enrollment ? true : lesson.is_preview;
  }, [user, enrollment, course]);

  const isPreviewLesson = useCallback((lesson: Lesson) => {
    return lesson.is_preview;
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
            <div className="animate-pulse space-y-6">
              <div className="h-96 bg-slate-100 rounded-3xl" />
              <div className="h-32 bg-slate-100 rounded-3xl" />
            </div>
            <div className="hidden lg:block h-[calc(100vh-4rem)] bg-slate-100 rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !currentLesson) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="max-w-md mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl border border-slate-200 p-8">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4 text-slate-400">
              <Loader2 className="w-8 h-8" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 mb-2">Unable to load lesson</h1>
            <p className="text-slate-500 mb-6">{error || "Lesson not found"}</p>
            <button
              onClick={() => router.back()}
              className="px-6 py-3 bg-[#FF6000] text-white rounded-xl font-medium hover:bg-[#E85500] transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isEnrolled = !!enrollment;
  const canAccessCurrent = canAccessLesson(currentLesson);
  const isPreview = currentLesson.is_preview && !isEnrolled;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200/60 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={() => course && router.push(`/courses/${course.id}`)}
                className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                aria-label="Back to course"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-slate-900 font-heading truncate max-w-xs sm:max-w-md">
                  {course?.title}
                </h1>
                <p className="text-xs text-slate-500">Learning in progress</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {isPreview && (
                <span className="px-3 py-1 rounded-full bg-orange-50 text-[#FF6000] text-xs font-bold">
                  Preview Mode
                </span>
              )}
              {isEnrolled && (
                <span className="px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-bold">
                  Enrolled
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
          {/* Lesson Player */}
          <div className="min-w-0">
            {canAccessCurrent ? (
              <LessonPlayer
                lesson={currentLesson}
                isCompleted={completedLessonIds.includes(currentLesson.id)}
                onToggleComplete={handleToggleComplete}
                isPreview={isPreview}
                materials={lessonMaterials}
                courseMaterials={courseMaterials}
                prevLessonId={prevLessonId}
                nextLessonId={nextLessonId}
                onPrevClick={handlePrevClick}
                onNextClick={handleNextClick}
              />
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4 text-slate-400">
                  <ChevronLeft className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Enrollment Required</h2>
                <p className="text-slate-500 mb-6 max-w-md mx-auto">
                  This lesson is only available to enrolled students. Please enroll in the course to access this content.
                </p>
                <button
                  onClick={() => course && router.push(`/courses/${course.id}`)}
                  className="px-6 py-3 bg-[#FF6000] text-white rounded-xl font-medium hover:bg-[#E85500] transition-colors"
                >
                  View Course Details
                </button>
              </div>
            )}

            {/* Progress Indicator */}
            {isEnrolled && modules.length > 0 && (
              <div className="mt-6 bg-white rounded-3xl border border-slate-200/80 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-slate-900">Course Progress</h3>
                  <span className="text-sm font-bold text-[#FF6000]">
                    {completedLessonIds.length} / {modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0)} lessons completed
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#FF6000] rounded-full transition-all duration-300"
                    style={{
                      width: `${modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) > 0
                        ? Math.round((completedLessonIds.length / modules.reduce((acc, m) => acc + (m.lessons?.length || 0), 0)) * 100)
                        : 0}%`
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Curriculum Sidebar */}
          <LessonCurriculumSidebar
            modules={modules}
            currentLessonId={currentLesson.id}
            completedLessonIds={completedLessonIds}
            prevLessonId={prevLessonId}
            nextLessonId={nextLessonId}
            onLessonClick={handleLessonClick}
            onPrevClick={handlePrevClick}
            onNextClick={handleNextClick}
            canAccessLesson={canAccessLesson}
            isPreviewLesson={isPreviewLesson}
          />
        </div>
      </main>

      {/* Course Completion Celebration */}
      {showCompletion && certificate && (
        <CourseCompletionCelebration
          courseTitle={course?.title || "Course"}
          certificate={certificate}
          onClose={() => setShowCompletion(false)}
        />
      )}
    </div>
  );
}

export default function CourseLearnPage({ params }: CourseLearnPageProps) {
  return (
    <AuthProvider>
      <CourseLearnPageContent params={params} />
    </AuthProvider>
  );
}