"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Eye, Loader2, Lock } from "lucide-react";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { ApiError } from "@/lib/api";
import type {
  Course,
  CourseMaterial,
  CourseModuleWithLessons,
} from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/utils/cn";
import CourseDetailClient from "../../../../courses/[id]/CourseDetailClient";

/**
 * Authorized preview of an unpublished course:
 * /courses/[id]/preview
 *
 * Why a separate client route instead of reusing the public detail route?
 * The public route (/courses/[id]) is a server component and apiRequest
 * only attaches the auth token in the browser, so its GetCourse call is
 * always unauthenticated — the backend 404s every unpublished course for
 * it (service.GetCourse / canInspectCourse). This page runs in the browser,
 * so the viewer's token is sent and the backend admits exactly the owner,
 * the course's institution representatives, and platform admins
 * (backend/internal/modules/course/service/service.go:416-442, 340-354).
 * Students and unauthenticated users get the same 404 as for a missing
 * course, and this page renders a clear "not available" state for it —
 * no crash, no fake content, and no public-access weakening: published
 * courses redirect to the public detail page.
 *
 * Modules/lessons/materials are only fetched after GetCourse succeeds, so
 * an unauthorized viewer never triggers those calls either (note the
 * backend ListCourseModules endpoint itself is ungated — see the report —
 * but this page does not call it until authorization is proven).
 */

type PreviewState = "loading" | "signin" | "not-found" | "error" | "ready";

async function fetchModulesWithLessons(
  courseId: string,
): Promise<CourseModuleWithLessons[]> {
  try {
    const modules = await courseService.listCourseModules(courseId);
    if (!modules?.length) return [];
    return await Promise.all(
      modules.map(async (module) => {
        try {
          const lessons = await courseService.listLessons(courseId, module.id);
          return { ...module, lessons: lessons ?? [] };
        } catch {
          return { ...module, lessons: [] };
        }
      }),
    );
  } catch {
    return [];
  }
}

export default function CoursePreviewPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, activeRole } = useAuth();

  const [state, setState] = useState<PreviewState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModuleWithLessons[]>([]);
  const [materials, setMaterials] = useState<CourseMaterial[]>([]);

  const fetchPreview = useCallback(async () => {
    if (!isAuthenticated) {
      setState("signin");
      return;
    }

    setState("loading");
    setErrorMessage(null);

    // The admin token is only used as a fallback: apiRequest already sends
    // it when no user token exists, but an admin who is ALSO signed in as
    // a learner sends the learner token first and GetCourse 404s. Retrying
    // with the dedicated admin token covers that case.
    const adminToken =
      typeof window !== "undefined"
        ? localStorage.getItem("adadinext_admin_token")
        : null;

    let courseData: Course;
    try {
      courseData = await courseService.getCourse(id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404 && adminToken) {
        try {
          courseData = await courseService.getCourse(id, {
            authToken: adminToken,
          });
        } catch (retryErr) {
          if (retryErr instanceof ApiError && retryErr.status === 404) {
            setState("not-found");
            return;
          }
          setErrorMessage(
            retryErr instanceof Error
              ? retryErr.message
              : "Failed to load this course preview.",
          );
          setState("error");
          return;
        }
      } else if (err instanceof ApiError && err.status === 404) {
        // The backend deliberately returns 404 for both missing courses
        // and courses the viewer may not preview.
        setState("not-found");
        return;
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to load this course preview.",
        );
        setState("error");
        return;
      }
    }

    // Preview is only for unpublished courses; published ones have a
    // canonical public page.
    if (courseData.status === "published") {
      router.replace(ROUTES.COURSE_DETAIL(courseData.id));
      return;
    }

    setCourse(courseData);

    const [modulesData, materialsData] = await Promise.all([
      fetchModulesWithLessons(courseData.id),
      courseService
        .listCourseMaterials(courseData.id)
        .catch(() => [] as CourseMaterial[]),
    ]);
    setModules(modulesData);
    setMaterials(materialsData || []);
    setState("ready");
  }, [id, isAuthenticated, router]);

  useEffect(() => {
    if (authLoading) return;
    fetchPreview();
  }, [authLoading, fetchPreview]);

  // Where "back" goes depends on who is previewing.
  const backHref =
    activeRole === "educator"
      ? ROUTES.EDUCATOR_COURSES
      : activeRole === "institution"
        ? ROUTES.DASHBOARD_INSTITUTION
        : ROUTES.COURSES;

  if (state === "ready" && course) {
    return (
      <CourseDetailClient
        initialCourse={course}
        initialModules={modules}
        initialReviews={[]}
        initialMaterials={materials}
        initialEnrollment={null}
        isPreview
      />
    );
  }

  // Non-ready states render inside the dashboard AppShell (this page
  // lives in the (dashboard) route group), so they size to the shell's
  // content column instead of a full viewport height.
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-[16px] border border-[#E2E8F0] bg-white p-6 text-center shadow-sm sm:p-8">
        {state === "loading" && (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary-hover" />
            <h1 className="mt-4 text-xl font-bold text-[#1E293B]">
              Loading course preview…
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#475569]">
              Checking your access to this course.
            </p>
          </>
        )}

        {state === "signin" && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#FFF7ED] text-[#C2410C]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#1E293B]">
              Sign in to preview this course
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#475569]">
              Course previews are only available to the course owner, its
              institution&apos;s reviewers and platform admins. Sign in with
              an account that has access.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link
                href={ROUTES.LOGIN}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
              >
                Sign In
              </Link>
              <Link
                href={ROUTES.COURSES}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#F8FAFC]"
              >
                Browse Courses
              </Link>
            </div>
          </>
        )}

        {state === "not-found" && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#DC2626]/10 text-[#DC2626]">
              <Eye className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#1E293B]">
              Course preview not available
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#475569]">
              This course doesn&apos;t exist, or you don&apos;t have access
              to preview it. Only the course owner, its institution&apos;s
              reviewers and platform admins can preview unpublished courses.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Link
                href={backHref}
                className={cn(
                  "inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]",
                )}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>
              <Link
                href={ROUTES.COURSES}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#F8FAFC]"
              >
                Browse Courses
              </Link>
            </div>
          </>
        )}

        {state === "error" && (
          <>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#DC2626]/10 text-[#DC2626]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#1E293B]">
              Something went wrong
            </h1>
            <p className="mt-2 break-words text-sm leading-6 text-[#475569]">
              {errorMessage || "Failed to load this course preview."}
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={fetchPreview}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A]"
              >
                Try Again
              </button>
              <Link
                href={backHref}
                className="inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#F8FAFC]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
