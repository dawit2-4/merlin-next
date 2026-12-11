"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Eye,
  FileText,
  Layers,
  Loader2,
  History,
  Building2,
  User,
  X,
} from "lucide-react";

import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import {
  institutionService,
  type Institution,
} from "@/features/institution/services/institutionService";
import { STITCH } from "@/features/course/components/stitch";
import {
  ReviewHistoryTimeline,
  InstructorInstitutionCard,
} from "@/features/course/components";
import { StatusBadge } from "@/features/course/components/StatusBadge";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import type {
  Course,
  CourseModule,
  CourseMaterial,
  CourseReviewHistory,
  Lesson,
  LessonMaterial,
} from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { formatDate, formatDateTime, formatPrice } from "@/utils/formatters";
import { cn } from "@/utils/cn";

/**
 * Institution review inspection view (route
 * /dashboard/institution/course-review/[id]).
 *
 * The institution dashboard used to link queued courses to the public
 * detail page, which 404s for representatives on unpublished courses.
 * This page uses the rep-scoped GetCourse access instead, and shows the
 * full course — modules, lessons, materials, educator, submitted date,
 * institution — plus the review-history timeline and the three review
 * actions (approve / reject / request changes).
 */
export default function InstitutionCourseReviewDetailPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { isAuthenticated, activeRole } = useAuth();

  const [institution, setInstitution] = useState<Institution | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessonsByModule, setLessonsByModule] = useState<Map<string, Lesson[]>>(
    new Map(),
  );
  const [materialsByLesson, setMaterialsByLesson] = useState<
    Map<string, LessonMaterial[]>
  >(new Map());
  const [courseMaterials, setCourseMaterials] = useState<CourseMaterial[]>([]);
  const [history, setHistory] = useState<CourseReviewHistory[]>([]);

  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showRevisionsModal, setShowRevisionsModal] = useState(false);
  const [revisionsFeedback, setRevisionsFeedback] = useState("");

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const data = await courseService.getCourseReviewHistory(id);
      setHistory(data || []);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Failed to load review history.",
      );
    } finally {
      setHistoryLoading(false);
    }
  }, [id]);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const inst = await institutionService.getMyInstitution();
      setInstitution(inst);

      const courseData = await courseService.getCourse(id);
      setCourse(courseData);

      const [moduleList, materials] = await Promise.all([
        courseService.listCourseModules(id),
        courseService.listCourseMaterials(id).catch(() => [] as CourseMaterial[]),
      ]);
      const sortedModules = [...moduleList].sort(
        (a, b) => a.order_index - b.order_index,
      );
      setModules(sortedModules);
      setCourseMaterials(materials || []);

      const lessonResults = await Promise.all(
        sortedModules.map(async (module) => ({
          moduleId: module.id,
          lessons: await courseService.listLessons(id, module.id),
        })),
      );
      const lessonMap = new Map<string, Lesson[]>();
      lessonResults.forEach(({ moduleId, lessons }) => {
        lessonMap.set(
          moduleId,
          [...lessons].sort((a, b) => a.order_index - b.order_index),
        );
      });
      setLessonsByModule(lessonMap);

      const materialResults = await Promise.all(
        lessonResults.flatMap(({ moduleId, lessons }) =>
          lessons.map(async (lesson) => ({
            lessonId: lesson.id,
            materials: await courseService.listLessonMaterials(
              id,
              moduleId,
              lesson.id,
            ),
          })),
        ),
      );
      const materialMap = new Map<string, LessonMaterial[]>();
      materialResults.forEach(({ lessonId, materials: mats }) => {
        materialMap.set(lessonId, mats);
      });
      setMaterialsByLesson(materialMap);

      await fetchHistory();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load course for review.",
      );
    } finally {
      setLoading(false);
    }
  }, [id, fetchHistory]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeRole !== "institution") {
      router.push("/");
      return;
    }
    fetchAll();
  }, [isAuthenticated, activeRole, fetchAll, router]);

  if (!isAuthenticated || activeRole !== "institution") {
    return null;
  }

  const isQueued = course?.status === "inst_pending_review";

  const handleApprove = async () => {
    if (!institution?.id || !course) return;
    setShowApproveModal(false);
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await courseService.approveCourseByInstitution(
        institution.id,
        course.id,
      );
      setCourse(updated);
      setSuccess(
        "Course approved and forwarded to platform admin review.",
      );
      await fetchHistory();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to approve course.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectConfirm = async () => {
    if (!institution?.id || !course || !rejectReason.trim()) return;
    setShowRejectModal(false);
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await courseService.rejectCourseByInstitution(
        institution.id,
        course.id,
        rejectReason.trim(),
      );
      setCourse(updated);
      setSuccess("Course rejected. The educator has been notified.");
      setRejectReason("");
      await fetchHistory();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reject course.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevisionsConfirm = async () => {
    if (!institution?.id || !course || !revisionsFeedback.trim()) return;
    setShowRevisionsModal(false);
    setActionLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await courseService.requestCourseRevisionsByInstitution(
        institution.id,
        course.id,
        revisionsFeedback.trim(),
      );
      setCourse(updated);
      setSuccess("Revisions requested. The educator has been notified.");
      setRevisionsFeedback("");
      await fetchHistory();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to request revisions.",
      );
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <div className={cn(STITCH.shell, "py-8")}>
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-56 rounded-lg bg-[#E2E8F0]" />
            <div className="h-40 rounded-[12px] bg-[#E2E8F0]" />
            <div className="h-64 rounded-[12px] bg-[#E2E8F0]" />
          </div>
        </div>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <div className={cn(STITCH.shell, "py-8")}>
          <div className="rounded-[12px] border border-[#DC2626]/25 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-[#1E293B]">
                  Could not load course
                </h2>
                <p className="mt-1 text-sm leading-6 text-[#475569]">{error}</p>
                <Link
                  href={ROUTES.DASHBOARD_INSTITUTION}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#C2410C] hover:underline"
                >
                  <ArrowLeft size={15} />
                  Back to institution dashboard
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const totalLessons = Array.from(lessonsByModule.values()).reduce(
    (total, lessons) => total + lessons.length,
    0,
  );
  const totalMaterials =
    courseMaterials.length +
    Array.from(materialsByLesson.values()).reduce(
      (total, mats) => total + mats.length,
      0,
    );

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-xl">
        <div
          className={cn(
            STITCH.shell,
            "flex items-center justify-between gap-4 py-3.5",
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={ROUTES.DASHBOARD_INSTITUTION}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[#64748B] transition-all hover:border-[#FF7A00]/40 hover:bg-[#FFF7ED] hover:text-[#C2410C]"
              aria-label="Back to institution dashboard"
            >
              <ArrowLeft size={18} />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary-hover">
                AdadiNEXT · Institution Review
              </p>
              <h1 className="truncate text-[22px] leading-[30px] font-bold tracking-tight text-[#1E293B]">
                {course?.title || "Course Review"}
              </h1>
            </div>
          </div>
          {course && (
            <div className="flex shrink-0 items-center gap-2">
              {/* The public detail route 404s unpublished courses; the
                  preview route shows the course as learners will see it. */}
              <Link
                href={ROUTES.COURSE_PREVIEW(course.id)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#1E293B] transition-colors hover:border-[#FF7A00]/40 hover:bg-[#FFF7ED] hover:text-[#C2410C]"
              >
                <Eye size={14} />
                Preview as learner
              </Link>
              <StatusBadge status={course.status} size="md" />
            </div>
          )}
        </div>
      </header>

      <main className={cn(STITCH.shell, "py-6 sm:py-8")}>
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-[12px] border border-[#DC2626]/25 bg-white p-4 text-[#DC2626]"
          >
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <p className="flex-1 text-sm leading-6">{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="rounded-[8px] p-1 transition hover:bg-[#DC2626]/5"
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-start gap-3 rounded-[12px] border border-[#059669]/25 bg-white p-4 text-[#059669]"
          >
            <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
            <p className="flex-1 text-sm font-semibold text-[#1E293B]">
              {success}
            </p>
            <button
              type="button"
              onClick={() => setSuccess(null)}
              className="rounded-[8px] p-1 transition hover:bg-[#059669]/5"
              aria-label="Dismiss success message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {course && !isQueued && (
          <div className="mb-5 flex items-start gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#64748B]" />
            <p className="text-sm leading-6 text-[#475569]">
              This course is no longer awaiting institution review (current
              status: <strong className="text-[#1E293B]">{course.status.replace(/_/g, " ")}</strong>
              ). Review actions are disabled — the decision is recorded in
              the history below.
            </p>
          </div>
        )}

        {course && (
          <div className="space-y-6">
            {/* Summary */}
            <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <h2 className="text-[22px] leading-[30px] font-bold text-[#1E293B]">
                    {course.title}
                  </h2>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#475569]">
                    {course.description || course.short_description || "No description provided."}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#475569]">
                    <span className="inline-flex items-center gap-1.5">
                      <User size={15} className="text-[#64748B]" />
                      Educator:{" "}
                      <strong className="text-[#1E293B]">
                        {course.educator_name || "Not available"}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 size={15} className="text-[#64748B]" />
                      Institution:{" "}
                      <strong className="text-[#1E293B]">
                        {course.institution_name ||
                          institution?.name ||
                          "Not specified"}
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={15} className="text-[#64748B]" />
                      Submitted {formatDate(course.created_at)}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#475569] ring-1 ring-[#E2E8F0]">
                      Level: {course.level}
                    </span>
                    <span className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#475569] ring-1 ring-[#E2E8F0]">
                      {course.access_type === "free"
                        ? "Free"
                        : `Premium · ${formatPrice(course.price, course.currency)}`}
                    </span>
                    <span className="rounded-full bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#475569] ring-1 ring-[#E2E8F0]">
                      {modules.length} modules · {totalLessons} lessons ·{" "}
                      {totalMaterials} materials
                    </span>
                  </div>
                </div>

                {isQueued && (
                  <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:flex-col">
                    <button
                      type="button"
                      onClick={() => setShowApproveModal(true)}
                      disabled={actionLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#059669] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#047857] disabled:opacity-50"
                    >
                      <CheckCircle2 size={16} />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRevisionsModal(true)}
                      disabled={actionLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#D97706] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#B45309] disabled:opacity-50"
                    >
                      <AlertCircle size={16} />
                      Request changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRejectModal(true)}
                      disabled={actionLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#DC2626] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#B91C1C] disabled:opacity-50"
                    >
                      <XCircle size={16} />
                      Reject
                    </button>
                  </div>
                )}
              </div>
              {actionLoading && (
                <p className="mt-4 inline-flex items-center gap-2 text-sm text-[#64748B]">
                  <Loader2 size={15} className="animate-spin" />
                  Processing review decision…
                </p>
              )}
            </section>

            {/* Instructor + institution */}
            <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
              <h3 className={STITCH.h3}>Instructor &amp; institution</h3>
              <div className="mt-4">
                <InstructorInstitutionCard
                  educatorName={course.educator_name}
                  institutionName={
                    course.institution_name || institution?.name
                  }
                />
              </div>
            </section>

            {/* Curriculum */}
            <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#FFF7ED] text-[#C2410C]">
                  <Layers size={16} />
                </span>
                <h3 className={STITCH.h3}>Course curriculum</h3>
              </div>
              {modules.length === 0 ? (
                <p className="text-sm text-[#475569]">
                  This course has no modules yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {modules.map((module, moduleIndex) => {
                    const lessons = lessonsByModule.get(module.id) || [];
                    return (
                      <article
                        key={module.id}
                        className="overflow-hidden rounded-[12px] border border-[#E2E8F0]"
                      >
                        <div className="flex items-start gap-3 bg-[#F8FAFC] p-4">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#FFF7ED] text-sm font-bold text-[#C2410C] ring-1 ring-[#FF7A00]/20">
                            {String(moduleIndex + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <h4 className="font-bold text-[#1E293B]">
                              {module.title}
                            </h4>
                            {module.description && (
                              <p className="mt-1 text-sm leading-6 text-[#475569]">
                                {module.description}
                              </p>
                            )}
                            <p className="mt-1 text-xs text-[#64748B]">
                              {lessons.length} lesson
                              {lessons.length !== 1 ? "s" : ""}
                            </p>
                          </div>
                        </div>
                        {lessons.length > 0 && (
                          <ul className="divide-y divide-[#E2E8F0]">
                            {lessons.map((lesson, lessonIndex) => {
                              const materials =
                                materialsByLesson.get(lesson.id) || [];
                              return (
                                <li key={lesson.id} className="p-4">
                                  <div className="flex items-start gap-3">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#F8FAFC] text-xs font-bold text-[#64748B] ring-1 ring-[#E2E8F0]">
                                      {lessonIndex + 1}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <p className="font-semibold text-[#1E293B]">
                                        {lesson.title}
                                        {lesson.is_preview && (
                                          <span className="ml-2 rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[10px] font-bold text-[#C2410C]">
                                            Preview
                                          </span>
                                        )}
                                      </p>
                                      {lesson.content && (
                                        <p className="mt-1 line-clamp-3 text-sm leading-6 text-[#475569]">
                                          {lesson.content}
                                        </p>
                                      )}
                                      <p className="mt-1 text-xs text-[#64748B]">
                                        {lesson.duration_min > 0
                                          ? `${lesson.duration_min} min`
                                          : "No duration set"}
                                        {" · "}
                                        {materials.length} material
                                        {materials.length !== 1 ? "s" : ""}
                                      </p>
                                      {materials.length > 0 && (
                                        <ul className="mt-2 space-y-1">
                                          {materials.map((material) => (
                                            <li
                                              key={material.id}
                                              className="flex items-center gap-2 text-xs text-[#475569]"
                                            >
                                              <FileText
                                                size={13}
                                                className="shrink-0 text-[#64748B]"
                                              />
                                              <a
                                                href={material.file_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="truncate font-medium text-[#C2410C] hover:underline"
                                              >
                                                {material.title}
                                              </a>
                                              <span className="shrink-0 text-[#64748B]">
                                                {material.file_type}
                                              </span>
                                            </li>
                                          ))}
                                        </ul>
                                      )}
                                    </div>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {courseMaterials.length > 0 && (
                <div className="mt-5">
                  <h4 className="mb-2 text-sm font-bold text-[#1E293B]">
                    Course-level materials
                  </h4>
                  <ul className="space-y-1">
                    {courseMaterials.map((material) => (
                      <li
                        key={material.id}
                        className="flex items-center gap-2 text-sm text-[#475569]"
                      >
                        <FileText size={15} className="shrink-0 text-[#64748B]" />
                        <a
                          href={material.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate font-medium text-[#C2410C] hover:underline"
                        >
                          {material.title}
                        </a>
                        <span className="shrink-0 text-xs text-[#64748B]">
                          {material.file_type}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Review history */}
            <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
              <ReviewHistoryTimeline
                history={history}
                loading={historyLoading}
                error={historyError}
                onRetry={fetchHistory}
              />
            </section>

            <p className="flex items-center gap-2 text-xs text-[#64748B]">
              <History size={13} />
              Submitted {formatDateTime(course.created_at)} · Last updated{" "}
              {formatDateTime(course.updated_at)}
            </p>
          </div>
        )}
      </main>

      {/* Approve confirmation */}
      <ConfirmationModal
        isOpen={showApproveModal}
        onClose={() => setShowApproveModal(false)}
        onConfirm={handleApprove}
        title="Approve course"
        message={`Approve "${course?.title || "this course"}" and forward it to platform admin review? The educator will be notified.`}
        confirmLabel="Approve"
        cancelLabel="Cancel"
        variant="success"
        loading={actionLoading}
        icon="success"
      />

      {/* Reject — reason required */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-2xl">
            <div className="p-6">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-100">
                  <XCircle className="h-5 w-5 text-rose-600" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Reject course
                </h3>
              </div>
              <p className="mb-4 text-sm text-slate-600">
                A reason is required — the educator will see it. Rejected
                courses cannot be edited afterwards.
              </p>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Enter rejection reason here..."
                rows={5}
                className="w-full rounded-[8px] border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-[#1E293B] outline-none transition placeholder:text-[#64748B] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/25"
              />
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowRejectModal(false);
                    setRejectReason("");
                  }}
                  className="rounded-[12px] border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#1E293B] transition hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRejectConfirm}
                  disabled={!rejectReason.trim() || actionLoading}
                  className="rounded-[12px] bg-[#DC2626] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionLoading ? "Rejecting..." : "Reject course"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Request changes — feedback required */}
      {showRevisionsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="w-full max-w-md overflow-hidden rounded-[16px] border border-slate-200/80 bg-white shadow-2xl">
            <div className="p-6">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100">
                  <AlertCircle className="h-5 w-5 text-amber-600" />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Request changes
                </h3>
              </div>
              <p className="mb-4 text-sm text-slate-600">
                Feedback is required — describe what the educator needs to
                change before resubmitting.
              </p>
              <textarea
                value={revisionsFeedback}
                onChange={(e) => setRevisionsFeedback(e.target.value)}
                placeholder="Enter your feedback here..."
                rows={5}
                className="w-full rounded-[8px] border border-[#E2E8F0] bg-white px-4 py-3 text-sm text-[#1E293B] outline-none transition placeholder:text-[#64748B] focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/25"
              />
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowRevisionsModal(false);
                    setRevisionsFeedback("");
                  }}
                  className="rounded-[12px] border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#1E293B] transition hover:bg-[#F8FAFC]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRevisionsConfirm}
                  disabled={!revisionsFeedback.trim() || actionLoading}
                  className="rounded-[12px] bg-[#D97706] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#B45309] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionLoading ? "Sending..." : "Request changes"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
