"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  ArrowLeft,
  BookOpen,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  PlayCircle,
} from "lucide-react";

import { AuthProvider, useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { LessonPlayer } from "@/features/course/components/LessonPlayer";
import { LessonCurriculumSidebar } from "@/features/course/components/LessonCurriculumSidebar";
import { CourseCompletionCelebration } from "@/features/course/components/CourseCompletionCelebration";

import type {
  Course,
  Lesson,
  Enrollment,
  LessonMaterial,
  CourseMaterial,
  CourseModuleWithLessons,
  CourseCertificate,
} from "@/types/course";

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
  const [certificate, setCertificate] = useState<CourseCertificate | null>(
    null,
  );

  // Resolve route parameters.
  const [courseId, setCourseId] = useState<string | null>(null);
  const [lessonId, setLessonId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    params.then(({ id, lessonId: currentId }) => {
      if (!cancelled) {
        setCourseId(id);
        setLessonId(currentId);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [params]);

  // Flatten lessons for navigation and progress calculations.
  const allLessons = useMemo(() => {
    return modules.flatMap((module) => module.lessons ?? []);
  }, [modules]);

  const totalLessons = allLessons.length;

  const progressPercentage = useMemo(() => {
    if (totalLessons === 0) return 0;

    return Math.min(
      100,
      Math.round((completedLessonIds.length / totalLessons) * 100),
    );
  }, [completedLessonIds.length, totalLessons]);

  // Load course, modules, lessons, enrollment and progress.
  const fetchData = useCallback(async () => {
    if (!courseId || !lessonId) return;

    try {
      setLoading(true);
      setError(null);

      // Reset page state to prevent showing stale course information.
      setCourse(null);
      setModules([]);
      setCurrentLesson(null);
      setEnrollment(null);
      setCompletedLessonIds([]);
      setLessonMaterials([]);
      setCourseMaterials([]);
      setPrevLessonId(null);
      setNextLessonId(null);
      setCertificate(null);
      setShowCompletion(false);

      // Load course and modules.
      const [courseData, modulesData] = await Promise.all([
        courseService.getCourse(courseId),
        courseService.listCourseModules(courseId),
      ]);

      setCourse(courseData);

      // Load lessons for every module concurrently.
      const modulesWithLessons: CourseModuleWithLessons[] = await Promise.all(
        modulesData.map(async (module) => {
          try {
            const lessons = await courseService.listLessons(
              courseId,
              module.id,
            );

            return {
              ...module,
              lessons: lessons ?? [],
            };
          } catch {
            return {
              ...module,
              lessons: [],
            };
          }
        }),
      );

      setModules(modulesWithLessons);

      // Flatten lessons into one ordered list.
      const lessons = modulesWithLessons.flatMap(
        (module) => module.lessons ?? [],
      );

      // Locate the lesson.
      const currentIndex = lessons.findIndex(
        (lesson) => lesson.id === lessonId,
      );

      if (currentIndex === -1) {
        throw new Error("Lesson not found in this course.");
      }

      const foundLesson = lessons[currentIndex];

      setCurrentLesson(foundLesson);

      // Navigation IDs.
      setPrevLessonId(currentIndex > 0 ? lessons[currentIndex - 1].id : null);

      setNextLessonId(
        currentIndex < lessons.length - 1 ? lessons[currentIndex + 1].id : null,
      );

      // Fetch enrollment.
      let enrollmentData: Enrollment | null = null;

      if (user) {
        try {
          const enrollments = await courseService.listEnrollments();

          enrollmentData =
            enrollments.find((item) => item.course_id === courseId) ?? null;

          setEnrollment(enrollmentData);
        } catch {
          // Enrollment information is optional for preview access.
        }
      }

      // Fetch full lesson details.
      const fullLesson = await courseService.getLesson(
        courseId,
        foundLesson.module_id,
        lessonId,
        enrollmentData?.id || undefined,
      );

      setCurrentLesson(fullLesson);

      // Load materials independently.
      const [lessonMaterialsResult, courseMaterialsResult] =
        await Promise.allSettled([
          courseService.listLessonMaterials(
            courseId,
            foundLesson.module_id,
            lessonId,
          ),
          courseService.listCourseMaterials(courseId),
        ]);

      if (lessonMaterialsResult.status === "fulfilled") {
        setLessonMaterials(lessonMaterialsResult.value ?? []);
      }

      if (courseMaterialsResult.status === "fulfilled") {
        setCourseMaterials(courseMaterialsResult.value ?? []);
      }

      // Load progress for enrolled learners.
      if (enrollmentData) {
        try {
          const progressData = await courseService.getCourseProgress(
            enrollmentData.id,
          );

          const completedIds = progressData.completedLessonIds ?? [];

          setCompletedLessonIds(completedIds);

          // Check for an existing certificate if the course is complete.
          if (progressData.percentage === 100) {
            try {
              const existingCertificate = await courseService.getCertificate(
                enrollmentData.id,
              );

              setCertificate(existingCertificate);
            } catch {
              // Certificate may not yet exist.
            }
          }
        } catch {
          // Progress is optional.
        }
      }
    } catch (err) {
      console.error("Failed to load lesson:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading this lesson.",
      );
    } finally {
      setLoading(false);
    }
  }, [courseId, lessonId, user]);

  useEffect(() => {
    if (courseId && lessonId) {
      fetchData();
    }
  }, [fetchData, courseId, lessonId]);

  // Lesson navigation.
  const handleLessonClick = useCallback(
    (targetLessonId: string) => {
      if (!course) return;

      router.push(`/courses/${course.id}/learn/${targetLessonId}`);
    },
    [router, course],
  );

  const handlePrevClick = useCallback(() => {
    if (!prevLessonId || !course) return;

    router.push(`/courses/${course.id}/learn/${prevLessonId}`);
  }, [router, course, prevLessonId]);

  const handleNextClick = useCallback(() => {
    if (!nextLessonId || !course) return;

    router.push(`/courses/${course.id}/learn/${nextLessonId}`);
  }, [router, course, nextLessonId]);

  // Update lesson completion.
  const handleToggleComplete = useCallback(
    async (completed: boolean) => {
      if (!enrollment || !currentLesson) return;

      const lessonIdToUpdate = currentLesson.id;

      const wasCompleted = completedLessonIds.includes(lessonIdToUpdate);

      // Prevent unnecessary API calls.
      if (wasCompleted === completed) return;

      // Optimistic update.
      setCompletedLessonIds((previous) =>
        completed
          ? Array.from(new Set([...previous, lessonIdToUpdate]))
          : previous.filter((id) => id !== lessonIdToUpdate),
      );

      try {
        await courseService.updateLessonProgress(
          enrollment.id,
          lessonIdToUpdate,
          completed,
        );

        // Refresh progress after completion.
        if (completed) {
          const progressData = await courseService.getCourseProgress(
            enrollment.id,
          );

          const completedIds = progressData.completedLessonIds ?? [];

          setCompletedLessonIds(completedIds);

          if (progressData.percentage === 100) {
            let issuedCertificate: CourseCertificate | null = null;

            try {
              issuedCertificate = await courseService.issueCertificate(
                enrollment.id,
              );
            } catch {
              // Certificate may already exist.
              try {
                issuedCertificate = await courseService.getCertificate(
                  enrollment.id,
                );
              } catch {
                issuedCertificate = null;
              }
            }

            if (issuedCertificate) {
              setCertificate(issuedCertificate);
              setShowCompletion(true);
            }
          }
        }
      } catch (err) {
        console.error("Failed to update lesson progress:", err);

        // Revert optimistic update.
        setCompletedLessonIds((previous) =>
          wasCompleted
            ? Array.from(new Set([...previous, lessonIdToUpdate]))
            : previous.filter((id) => id !== lessonIdToUpdate),
        );
      }
    },
    [enrollment, currentLesson, completedLessonIds],
  );

  // Access control UI.
  const canAccessLesson = useCallback(
    (lesson: Lesson) => {
      if (!user) {
        return lesson.is_preview;
      }

      if (enrollment) {
        return true;
      }

      return lesson.is_preview;
    },
    [user, enrollment],
  );

  const isPreviewLesson = useCallback((lesson: Lesson) => {
    return lesson.is_preview;
  }, []);

  // Loading state.
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header skeleton */}
          <div className="h-16 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 animate-pulse mb-8" />

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
            <div className="space-y-6">
              <div className="aspect-video bg-slate-200 dark:bg-slate-800 rounded-3xl animate-pulse" />

              <div className="h-32 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 animate-pulse" />
            </div>

            <div className="hidden lg:block h-[calc(100vh-8rem)] bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 animate-pulse" />
          </div>

          <div className="flex items-center justify-center gap-2 mt-8 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-primary-hover" />
            Loading your learning experience...
          </div>
        </div>
      </div>
    );
  }

  // Error state.
  if (error || !currentLesson || !course) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-50 dark:bg-red-950/30 flex items-center justify-center mx-auto mb-5">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>

          <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Unable to load lesson
          </h1>

          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            {error || "We couldn't find the lesson you're looking for."}
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={fetchData}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-primary hover:bg-primary-hover text-on-primary rounded-xl font-semibold transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Try again
            </button>

            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Go back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isEnrolled = Boolean(enrollment);
  const canAccessCurrent = canAccessLesson(currentLesson);
  const isPreview = currentLesson.is_preview && !isEnrolled;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between min-h-16 gap-4">
            {/* Course navigation */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => router.push(`/courses/${course.id}`)}
                className="flex-shrink-0 p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Back to course"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-heading truncate">
                  {course.title}
                </h1>

                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {currentLesson.title}
                </p>
              </div>
            </div>

            {/* Status */}
            <div className="flex items-center gap-2 flex-shrink-0">
              {isPreview && (
                <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-orange-50 dark:bg-orange-950/30 border border-orange-100 dark:border-orange-900/40 text-primary-hover text-xs font-bold">
                  <PlayCircle className="w-3.5 h-3.5" />
                  Preview
                </span>
              )}

              {isEnrolled && (
                <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Enrolled
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6 lg:gap-8">
          {/* Lesson player */}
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
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-8 sm:p-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-orange-50 dark:bg-orange-950/30 flex items-center justify-center mx-auto mb-5">
                  <GraduationCap className="w-8 h-8 text-primary-hover" />
                </div>

                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                  Enrollment required
                </h2>

                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-md mx-auto leading-relaxed">
                  This lesson is available to enrolled learners. Enroll in this
                  course to unlock the full curriculum and learning materials.
                </p>

                <button
                  type="button"
                  onClick={() => router.push(`/courses/${course.id}`)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary-hover text-on-primary rounded-xl font-semibold transition-all active:scale-[0.98]"
                >
                  <BookOpen className="w-4 h-4" />
                  View course details
                </button>
              </div>
            )}

            {/* Progress */}
            {isEnrolled && totalLessons > 0 && (
              <section className="mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-5 sm:p-6">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-primary-hover" />

                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Course progress
                    </h2>
                  </div>

                  <span className="text-sm font-bold text-primary-hover tabular-nums">
                    {progressPercentage}%
                  </span>
                </div>

                {/* Progress bar */}
                <div
                  className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden"
                  role="progressbar"
                  aria-valuenow={progressPercentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Course completion progress"
                >
                  <div
                    className="h-full bg-gradient-to-r from-[#FF6000] to-[#FF8533] rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 mt-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {completedLessonIds.length} of {totalLessons} lessons
                    completed
                  </p>

                  {progressPercentage === 100 && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Completed
                    </span>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Curriculum sidebar */}
          <aside className="min-w-0">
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
          </aside>
        </div>
      </main>

      {/* Course completion */}
      {showCompletion && certificate && (
        <CourseCompletionCelebration
          courseTitle={course.title}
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
