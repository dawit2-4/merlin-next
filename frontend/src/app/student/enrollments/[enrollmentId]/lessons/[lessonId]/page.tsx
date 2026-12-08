"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { LessonPlayer } from "@/features/course/components";
import { EmptyState } from "@/features/course/components";
import type { Lesson, Enrollment } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import Link from "next/link";

interface LessonPlayerPageProps {
  params: { enrollmentId: string; lessonId: string };
}

export default function StudentLessonPlayerPage({
  params,
}: LessonPlayerPageProps) {
  const { enrollmentId, lessonId } = params;
  const { isAuthenticated, activeRole } = useAuth();
  const router = useRouter();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [courseTitle, setCourseTitle] = useState<string | null>(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEnrollment = useCallback(async () => {
    try {
      const res = await courseService.getEnrollment(enrollmentId);
      setEnrollment(res);
    } catch (err) {
      console.error("Failed to load enrollment:", err);
    }
  }, [enrollmentId]);

  const fetchLesson = useCallback(async () => {
    try {
      setLoading(true);
      // We need course_id and module_id to fetch the lesson.
      // Get them from the enrollment's course, then find the module containing this lesson.
      if (!enrollment) return;

      const modules = await courseService.listCourseModules(
        enrollment.course_id
      );
      let targetModuleId = "";
      let targetLesson: Lesson | null = null;

      for (const m of modules) {
        const lessons = await courseService.listLessons(
          enrollment.course_id,
          m.id
        );
        const found = lessons.find((l) => l.id === lessonId);
        if (found) {
          targetModuleId = m.id;
          targetLesson = found;
          break;
        }
      }

      if (!targetLesson) {
        setError("Lesson not found in this course.");
        setLoading(false);
        return;
      }

      // Fetch full lesson content (authenticated, with enrollment_id for access check)
      const res = await courseService.getLesson(
        enrollment.course_id,
        targetModuleId,
        lessonId,
        enrollmentId
      );
      setLesson(res);
      setIsCompleted(
        (res as { is_completed?: boolean }).is_completed || false
      );

      // Real course title for the header (the enrollment itself carries
      // no title); "Course unavailable" when it cannot be loaded.
      try {
        const course = await courseService.getCourse(enrollment.course_id);
        setCourseTitle(course.title);
      } catch {
        setCourseTitle(null);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load lesson";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [enrollmentId, lessonId, enrollment]);

  const handleToggleComplete = useCallback(
    async (completed: boolean) => {
      if (!enrollment) return;
      try {
        const res = await courseService.updateLessonProgress(
          enrollmentId,
          lessonId,
          completed
        );
        setIsCompleted(res.is_completed);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to update progress";
        setError(message);
      }
    },
    [enrollmentId, lessonId, enrollment]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (activeRole !== "student") {
      router.push(ROUTES.DASHBOARD);
      return;
    }
    fetchEnrollment();
  }, [isAuthenticated, activeRole, router, fetchEnrollment]);

  useEffect(() => {
    if (enrollment) {
      fetchLesson();
    }
  }, [enrollment, fetchLesson]);

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="animate-pulse h-8 w-32 rounded-full bg-slate-200" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <h1 className="text-2xl font-bold text-slate-900 font-heading">
              Lesson
            </h1>
          </div>
        </header>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <EmptyState
            icon={<span className="w-12 h-12 text-slate-300">⚠️</span>}
            title="Unable to load lesson"
            description={error}
            action={
              <Link
                href={ROUTES.STUDENT_ENROLLMENTS}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-hover transition-colors"
              >
                Back to Enrollments
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (!lesson) return <EmptyState title="Lesson not found" />;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="bg-white border-b border-[#E2E8F0] sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <Link
                href={ROUTES.STUDENT_ENROLLMENTS}
                className="text-sm text-slate-500 hover:text-primary-hover hover:underline"
              >
                ← My Enrollments
              </Link>
              <h1 className="text-2xl font-bold text-slate-900 font-heading mt-1">
                {lesson.title}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {courseTitle ?? "Course unavailable"}
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <LessonPlayer
          lesson={lesson}
          isCompleted={isCompleted}
          onToggleComplete={handleToggleComplete}
          isPreview={lesson.is_preview}
        />
      </div>
    </div>
  );
}
