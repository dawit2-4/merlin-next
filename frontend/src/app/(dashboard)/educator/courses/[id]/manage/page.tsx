"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Pencil,
  Layers,
  FileText,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Clock,
  Lock,
  Send,
  ChevronRight,
  GraduationCap,
  X,
  Check,
  Star,
  Users,
  History,
  Eye,
  Undo2,
  Archive,
  Trash2,
} from "lucide-react";

import { useAuth } from "@/store/AuthContext";
import { courseService, type ApiError, type PublishValidationError } from "@/features/course/services";
import {
  StatusBadge,
  type CourseStatus,
} from "@/features/course/components/StatusBadge";
import {
  STITCH,
  CourseSubNav,
  ReadinessChecklist,
  ReviewPipeline,
  type ReadinessCheckItem,
} from "@/features/course/components/stitch";
import {
  ReviewHistoryTimeline,
  InstructorInstitutionCard,
} from "@/features/course/components";
import {
  CurriculumBuilder,
  type ModuleFormData,
  type SelectedLesson,
} from "@/features/course/components/manage/CurriculumBuilder";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import type {
  Course,
  CourseModule,
  CourseReview,
  CourseReviewHistory,
  CourseStudent,
  CourseVersion,
  Lesson,
  LessonMaterial,
} from "@/types/course";
import {
  getCourseStatusLabel,
  isCourseEditable,
  isCourseUnderReview,
} from "@/types/course";
import { formatDate, formatDuration, formatPrice } from "@/utils/formatters";
import {
  getProviderTypeLabel,
  SKILLS_STAGES,
} from "@/features/course/educatorCourse";
import { cn } from "@/utils/cn";
import { ROUTES } from "@/constants/routes";
import { useCourseCover } from "@/features/course/useCourseCover";
import { useTranslation } from "@/i18n/LanguageContext";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]";

type ManageTab = "overview" | "curriculum" | "review" | "history";

export default function EducatorCourseManagePage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { isAuthenticated, activeRole } = useAuth();
  const { t } = useTranslation();

  const [modules, setModules] = useState<CourseModule[]>([]);
  const [lessonsByModule, setLessonsByModule] = useState<Map<string, Lesson[]>>(
    new Map(),
  );
  const [materialsByLesson, setMaterialsByLesson] = useState<
    Map<string, LessonMaterial[]>
  >(new Map());
  const [reviews, setReviews] = useState<CourseReview[]>([]);

  // Enrolled learners roster (GET /courses/:id/students, owner-only).
  // studentsError stays separate from the page error so a roster failure
  // shows an honest section-level error instead of an empty list.
  const [students, setStudents] = useState<CourseStudent[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsError, setStudentsError] = useState<string | null>(null);
  const [studentStatusFilter, setStudentStatusFilter] = useState<
    "all" | "active" | "completed" | "withdrawn"
  >("all");

  // Full course record (was previously only title/description/category).
  // The extra fields are real API fields used by the Stitch overview,
  // published view and review history — no new endpoints are called
  // for them beyond the existing getCourse call, plus listCourseReviews
  // (already used by the public course page) for the real rating.
  const [course, setCourse] = useState<Course | null>(null);
  const [courseStatus, setCourseStatus] = useState<string>("draft");

  // The educator's real uploaded cover for the status card — no AI
  // fallback art here, so a missing cover shows no image slot at all.
  // Unpublished covers are fetched with auth inside the hook.
  const { coverSrc: uploadedCoverSrc, onCoverError: onUploadedCoverError } =
    useCourseCover(
      {
        title: course?.title,
        thumbnail_url: course?.thumbnail_url,
        status: course?.status,
      },
      { fallbackToAiCover: false },
    );
  const [reviewFeedback, setReviewFeedback] = useState("");

  const [loading, setLoading] = useState(true);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Stitch screen 9 — shown only after a real successful submit call.
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ManageTab>("overview");

  const [showModuleForm, setShowModuleForm] = useState(false);
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);

  const [moduleForm, setModuleForm] = useState<ModuleFormData>({
    title: "",
    description: "",
    order_index: 1,
  });

  const [selectedLesson, setSelectedLesson] = useState<SelectedLesson | null>(
    null,
  );

  // Confirmation modal states
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showDeleteModuleModal, setShowDeleteModuleModal] = useState<string | null>(null);
  const [showDeleteMaterialModal, setShowDeleteMaterialModal] = useState<{ moduleId: string; lessonId: string; materialId: string } | null>(null);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [showDeleteCourseModal, setShowDeleteCourseModal] = useState(false);
  const [showArchiveCourseModal, setShowArchiveCourseModal] = useState(false);

  // Course versions (GET /courses/:id/versions, P3).
  const [versions, setVersions] = useState<CourseVersion[]>([]);

  // Review history (GET /courses/:id/review-history) — the full
  // append-only timeline, fetched when the History tab is opened.
  const [reviewHistory, setReviewHistory] = useState<CourseReviewHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Both backend review statuses mean "under review": admin review
  // (pending_review) and institution review (inst_pending_review, set by
  // SubmitCourseForInstitutionReview). The UI must treat them the same
  // wherever it means "awaiting review / editing locked" — the two
  // statuses stay distinct in the backend pipeline, so they are not
  // collapsed into one value here.
  const isUnderReview = isCourseUnderReview(courseStatus);

  // Backend edit lock (service.requireEditableCourse): only draft or
  // revision_required courses can be edited. Published, rejected,
  // under-review and archived courses are locked — the backend rejects
  // UpdateCourse and module/lesson/material writes in those states.
  const canEdit = isCourseEditable(courseStatus);

  // Header identity line under the title: who provides the course.
  // (The raw database course ID used to sit here — internal identifiers
  // don't belong in the UI.) Institution courses name the institution
  // when the API returns it; unknown provider shows no line at all.
  const providerLabel = getProviderTypeLabel(course?.provider_type);
  const providerLine = providerLabel
    ? course?.provider_type === "institution" && course?.institution_name
      ? `${providerLabel} · ${course.institution_name}`
      : providerLabel
    : null;
  const skillsStage = SKILLS_STAGES.find(
    (s) => s.id === course?.skills_stage,
  );

  // Enrolled learners roster, filtered by the status chips.
  const studentCounts = useMemo(
    () => ({
      all: students.length,
      active: students.filter((s) => s.status === "active").length,
      completed: students.filter((s) => s.status === "completed").length,
      withdrawn: students.filter((s) => s.status === "withdrawn").length,
    }),
    [students],
  );
  const visibleStudents = useMemo(
    () =>
      studentStatusFilter === "all"
        ? students
        : students.filter((s) => s.status === studentStatusFilter),
    [students, studentStatusFilter],
  );

  // --------------------------------------------------
  // Fetch course + modules + reviews
  // --------------------------------------------------

  const fetchModules = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      setStudentsLoading(true);
      setStudentsError(null);
      const [courseData, moduleList, reviewList, versionList, studentList] =
        await Promise.all([
          courseService.getCourse(id),
          courseService.listCourseModules(id),
          courseService.listCourseReviews(id).catch(() => [] as CourseReview[]),
          courseService.listCourseVersions(id).catch(() => [] as CourseVersion[]),
          courseService.listCourseStudents(id).catch((err: unknown) => {
            setStudentsError(
              err instanceof Error
                ? err.message
                : "Failed to load enrolled learners.",
            );
            return [] as CourseStudent[];
          }),
        ]);
      setStudents(studentList || []);
      setStudentsLoading(false);

      setCourse(courseData);
      setVersions(versionList || []);
      setCourseStatus(courseData.status);
      setReviewFeedback(courseData.review_feedback || "");
      setReviews(reviewList || []);

      setModules([...moduleList].sort((a, b) => a.order_index - b.order_index));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load course.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated) return;

    if (activeRole !== "educator") {
      router.push("/");
      return;
    }

    fetchModules();
  }, [isAuthenticated, activeRole, fetchModules, router]);

  // --------------------------------------------------
  // Review history — full timeline from the backend
  // --------------------------------------------------

  const fetchReviewHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const data = await courseService.getCourseReviewHistory(id);
      setReviewHistory(data || []);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : "Failed to load review history.",
      );
    } finally {
      setHistoryLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (activeTab === "history" && isAuthenticated && activeRole === "educator") {
      fetchReviewHistory();
    }
  }, [activeTab, isAuthenticated, activeRole, fetchReviewHistory]);

  // Session notice from the create wizard: when course creation
  // succeeded but a later step (planned curriculum, or submit for
  // review) failed, the wizard lands here with the course saved as a
  // draft and leaves an honest error in sessionStorage. Read it once
  // on mount, then clear it. Declared after the fetch effect so the
  // fetch's synchronous setError(null) does not wipe it.
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("adadinext:course-notice");
      if (!raw) return;
      sessionStorage.removeItem("adadinext:course-notice");
      const notice = JSON.parse(raw) as { type?: string; message?: string };
      if (notice?.message) {
        if (notice.type === "error") setError(notice.message);
        else setSuccess(notice.message);
      }
    } catch {
      // A malformed notice is ignored — the course itself loaded fine.
    }
  }, []);

  // --------------------------------------------------
  // Withdraw / delete / archive (backend lifecycle rules)
  // --------------------------------------------------

  // Withdraw: educator owner only, from inst_pending_review or
  // pending_review back to draft. History is recorded by the backend.
  const handleWithdrawConfirm = async () => {
    setShowWithdrawModal(false);
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await courseService.withdrawCourse(id);
      setCourse(updated);
      setCourseStatus(updated.status);
      setReviewFeedback(updated.review_feedback || "");
      setSubmittedAt(null);
      setSuccess(
        "Course withdrawn from review and returned to draft. You can edit it and resubmit when ready.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to withdraw course.");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete: backend soft-deletes draft / revision_required / rejected
  // courses without enrollments only. Awaiting-review courses must be
  // withdrawn first; published or enrolled courses must be archived
  // instead — the backend returns a clear 400 for those, surfaced here.
  const handleDeleteCourseConfirm = async () => {
    setShowDeleteCourseModal(false);
    setSubmitting(true);
    setError(null);
    try {
      await courseService.deleteCourse(id);
      router.push("/educator/courses");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete course.";
      setError(
        /must be archived/i.test(message)
          ? "This course has enrollments, so it can only be archived — deleting would discard its history."
          : /withdraw/i.test(message)
            ? "This course is awaiting review. Withdraw it from review first, then delete it."
            : message,
      );
      setSubmitting(false);
    }
  };

  // Archive: owner (or same-institution rep) may archive any
  // non-archived course. Enrollments, progress, certificates, reviews
  // and history are never deleted.
  const handleArchiveCourseConfirm = async () => {
    setShowArchiveCourseModal(false);
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await courseService.archiveCourse(id);
      const updated = await courseService.getCourse(id);
      setCourse(updated);
      setCourseStatus(updated.status);
      setSuccess("Course archived. Enrollments, progress and review history are preserved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to archive course.");
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Reorder modules / lessons (swap order_index via the
  // existing update endpoints — no new endpoint)
  // --------------------------------------------------

  const handleMoveModule = async (moduleId: string, direction: "up" | "down") => {
    const sorted = [...modules].sort((a, b) => a.order_index - b.order_index);
    const index = sorted.findIndex((m) => m.id === moduleId);
    const target = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || target < 0 || target >= sorted.length) return;

    const current = sorted[index];
    const other = sorted[target];
    setSubmitting(true);
    setError(null);
    try {
      await courseService.updateModule(id, current.id, {
        title: current.title,
        description: current.description,
        order_index: other.order_index,
      });
      await courseService.updateModule(id, other.id, {
        title: other.title,
        description: other.description,
        order_index: current.order_index,
      });
      await fetchModules();
      setSuccess("Module order updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reorder module.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleMoveLesson = async (
    moduleId: string,
    lessonId: string,
    direction: "up" | "down",
  ) => {
    const lessons = [...(lessonsByModule.get(moduleId) || [])].sort(
      (a, b) => a.order_index - b.order_index,
    );
    const index = lessons.findIndex((l) => l.id === lessonId);
    const target = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || target < 0 || target >= lessons.length) return;

    const current = lessons[index];
    const other = lessons[target];
    setSubmitting(true);
    setError(null);
    try {
      await courseService.updateLesson(id, moduleId, current.id, {
        title: current.title,
        content: current.content,
        video_url: current.video_url,
        duration_min: current.duration_min,
        order_index: other.order_index,
        is_preview: current.is_preview,
      });
      await courseService.updateLesson(id, moduleId, other.id, {
        title: other.title,
        content: other.content,
        video_url: other.video_url,
        duration_min: other.duration_min,
        order_index: current.order_index,
        is_preview: other.is_preview,
      });
      await fetchModules();
      setSuccess("Lesson order updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reorder lesson.");
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Fetch lessons + materials
  // --------------------------------------------------

  useEffect(() => {
    if (!isAuthenticated || activeRole !== "educator") return;

    let cancelled = false;

    const loadLessonsAndMaterials = async () => {
      setMaterialsLoading(true);

      try {
        const moduleResults = await Promise.all(
          modules.map(async (module) => ({
            moduleId: module.id,
            lessons: await courseService.listLessons(id, module.id),
          })),
        );

        if (cancelled) return;

        const lessonMap = new Map<string, Lesson[]>();

        moduleResults.forEach(({ moduleId, lessons }) => {
          lessonMap.set(moduleId, lessons);
        });

        setLessonsByModule(lessonMap);

        const allLessons = moduleResults.flatMap(({ moduleId, lessons }) =>
          lessons.map((lesson) => ({ moduleId, lesson })),
        );

        const materialResults = await Promise.all(
          allLessons.map(async ({ moduleId, lesson }) => ({
            lessonId: lesson.id,
            materials: await courseService.listLessonMaterials(
              id,
              moduleId,
              lesson.id,
            ),
          })),
        );

        if (cancelled) return;

        const materialMap = new Map<string, LessonMaterial[]>();

        materialResults.forEach(({ lessonId, materials }) => {
          materialMap.set(lessonId, materials);
        });

        setMaterialsByLesson(materialMap);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load lessons or materials.",
          );
        }
      } finally {
        if (!cancelled) setMaterialsLoading(false);
      }
    };

    loadLessonsAndMaterials();

    return () => {
      cancelled = true;
    };
  }, [modules, id, isAuthenticated, activeRole]);

  // --------------------------------------------------
  // Create a new draft version (P3)
  // --------------------------------------------------
  // Published and rejected courses are locked, but a new draft version
  // can be cloned from the published (or rejected) version, edited,
  // and submitted for review again. The source version is never
  // modified and learners stay pinned to their enrolled version.

  const handleCreateNewDraftVersion = async () => {
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const version = await courseService.createNewDraftVersion(id);
      const refreshed = await courseService.getCourse(id);
      const refreshedVersions = await courseService
        .listCourseVersions(id)
        .catch(() => [] as CourseVersion[]);
      setCourse(refreshed);
      setVersions(refreshedVersions);
      setCourseStatus(refreshed.status);
      setSuccess(
        `Draft version ${version.version_number} created. Edit it, then submit it for review — the published version is unchanged until the new version is approved.`,
      );
      setActiveTab("curriculum");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create a new draft version.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Submit for review (institution first, or platform directly
  // for independent courses)
  // --------------------------------------------------

  const handleSubmitForInstitutionReview = () => {
    setShowSubmitModal(true);
  };

  const handleSubmitConfirm = async () => {
    const isResubmission = courseStatus === "revision_required";
    const isIndependent = course?.provider_type === "independent";
    const action = isResubmission
      ? "resubmit for review"
      : isIndependent
        ? "submit for platform review"
        : "submit for institution review";

    setShowSubmitModal(false);
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const submittedCourse = isIndependent
        ? await courseService.submitCourseForReview(id)
        : await courseService.submitCourseForInstitutionReview(id);

      setCourse(submittedCourse);
      setCourseStatus(submittedCourse.status);
      setReviewFeedback(submittedCourse.review_feedback || "");
      setSubmittedAt(submittedCourse.updated_at || new Date().toISOString());

      setShowModuleForm(false);
      setSelectedLesson(null);

      setSuccess(
        isResubmission
          ? isIndependent
            ? "Your course has been resubmitted for platform review."
            : "Your course has been resubmitted for institution review."
          : isIndependent
            ? "Your course has been submitted for platform review."
            : "Your course has been submitted for institution review.",
      );
      setActiveTab("review");
    } catch (err) {
      const apiError = err as ApiError;
      if (apiError.validationErrors) {
        setError(formatValidationErrors(apiError.validationErrors));
      } else {
        setError(
          err instanceof Error ? err.message : `Failed to ${action} course.`,
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Module form
  // --------------------------------------------------

  const openCreateModuleForm = () => {
    setEditingModuleId(null);

    setModuleForm({
      title: "",
      description: "",
      order_index: modules.length + 1,
    });

    setShowModuleForm(true);
    setError(null);
    setSuccess(null);
  };

  const openEditModuleForm = (module: CourseModule) => {
    setEditingModuleId(module.id);

    setModuleForm({
      title: module.title,
      description: module.description || "",
      order_index: module.order_index,
    });

    setShowModuleForm(true);
    setError(null);
    setSuccess(null);
  };

  const closeModuleForm = () => {
    setShowModuleForm(false);
    setEditingModuleId(null);
  };

  const handleModuleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!moduleForm.title.trim()) {
      setError("Module title is required.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        title: moduleForm.title.trim(),
        description: moduleForm.description.trim(),
        order_index: Number(moduleForm.order_index),
      };

      if (editingModuleId) {
        await courseService.updateModule(id, editingModuleId, payload);
        setSuccess("Module updated successfully.");
      } else {
        await courseService.createModule(id, payload);
        setSuccess("Module created successfully.");
      }

      closeModuleForm();
      await fetchModules();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save module.");
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Delete module
  // --------------------------------------------------

  const handleDeleteModule = (moduleId: string) => {
    setShowDeleteModuleModal(moduleId);
  };

  const handleDeleteModuleConfirm = async (moduleId: string) => {
    setShowDeleteModuleModal(null);
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await courseService.deleteModule(id, moduleId);

      setModules((prev) => prev.filter((module) => module.id !== moduleId));

      setLessonsByModule((prev) => {
        const next = new Map(prev);
        next.delete(moduleId);
        return next;
      });

      setSuccess("Module deleted successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete module.");
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Create lesson material
  // --------------------------------------------------

  const handleCreateMaterial = async (data: {
    title: string;
    file_url: string;
    file_type: string;
  }) => {
    if (!selectedLesson) return;

    setError(null);
    setSuccess(null);

    try {
      const createdMaterial = await courseService.createLessonMaterial(
        selectedLesson.courseId,
        selectedLesson.moduleId,
        selectedLesson.lessonId,
        data,
      );

      setMaterialsByLesson((prev) => {
        const next = new Map(prev);
        const existing = next.get(selectedLesson.lessonId) || [];

        next.set(selectedLesson.lessonId, [...existing, createdMaterial]);

        return next;
      });

      setSelectedLesson(null);
      setSuccess("Material added successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add material.");
      throw err;
    }
  };

  // --------------------------------------------------
  // Upload lesson material file (P2)
  // --------------------------------------------------

  const handleUploadMaterial = async (file: File, title: string) => {
    if (!selectedLesson) return;

    setError(null);
    setSuccess(null);

    try {
      const createdMaterial = await courseService.uploadLessonMaterialFile(
        selectedLesson.courseId,
        selectedLesson.moduleId,
        selectedLesson.lessonId,
        file,
      );

      setMaterialsByLesson((prev) => {
        const next = new Map(prev);
        const existing = next.get(selectedLesson.lessonId) || [];

        next.set(selectedLesson.lessonId, [...existing, createdMaterial]);

        return next;
      });

      setSelectedLesson(null);
      setSuccess(`"${title || createdMaterial.title}" uploaded successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload material.");
      throw err;
    }
  };

  // --------------------------------------------------
  // Delete material
  // --------------------------------------------------

  const handleRemoveMaterial = (
    moduleId: string,
    lessonId: string,
    materialId: string,
  ) => {
    setShowDeleteMaterialModal({ moduleId, lessonId, materialId });
  };

  const handleDeleteMaterialConfirm = async (
    moduleId: string,
    lessonId: string,
    materialId: string,
  ) => {
    setShowDeleteMaterialModal(null);
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await courseService.deleteLessonMaterial(
        id,
        moduleId,
        lessonId,
        materialId,
      );

      setMaterialsByLesson((prev) => {
        const next = new Map(prev);

        next.set(
          lessonId,
          (next.get(lessonId) || []).filter(
            (material) => material.id !== materialId,
          ),
        );

        return next;
      });

      setSuccess("Material removed successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to remove material.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  // --------------------------------------------------
  // Derived counts
  // --------------------------------------------------

  const totalLessons = Array.from(lessonsByModule.values()).reduce(
    (total, lessons) => total + lessons.length,
    0,
  );

  const totalMaterials = Array.from(materialsByLesson.values()).reduce(
    (total, materials) => total + materials.length,
    0,
  );

  const totalDurationMin = Array.from(lessonsByModule.values()).reduce(
    (total, lessons) =>
      total + lessons.reduce((sum, l) => sum + (l.duration_min || 0), 0),
    0,
  );

  // Real average rating, computed only from real reviews.
  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviews.length
      : null;

  // --------------------------------------------------
  // Publishing readiness checks (Stitch screen 7)
  // --------------------------------------------------

  const readinessChecks = useMemo<ReadinessCheckItem[]>(() => {
    const hasTitle = course?.title != null && course.title.trim().length > 0;
    const hasDescription =
      course?.description != null && course.description.trim().length > 0;
    const hasCategory = course?.category_id != null;

    const checks: ReadinessCheckItem[] = [
      {
        label: "Course title",
        met: hasTitle,
        detail: hasTitle ? "Title is set" : "Title is required to publish",
        actionHref: hasTitle ? undefined : `/educator/courses/${id}/edit`,
        actionLabel: hasTitle ? undefined : "Edit course details",
      },
      {
        label: "Course description",
        met: hasDescription,
        detail: hasDescription ? "Description is set" : "Description is required to publish",
        actionHref: hasDescription ? undefined : `/educator/courses/${id}/edit`,
        actionLabel: hasDescription ? undefined : "Edit course details",
      },
      {
        label: "Course category",
        met: hasCategory,
        detail: hasCategory ? "Category is selected" : "A category must be selected",
        actionHref: hasCategory ? undefined : `/educator/courses/${id}/edit`,
        actionLabel: hasCategory ? undefined : "Edit course details",
      },
      {
        label: "At least one module",
        met: modules.length > 0,
        detail: modules.length === 0
          ? "Create at least one module"
          : `${modules.length} module${modules.length !== 1 ? "s" : ""} created`,
      },
      {
        label: "At least one lesson in a module",
        met: totalLessons > 0,
        detail: totalLessons === 0
          ? "Add lessons to your modules"
          : `${totalLessons} lesson${totalLessons !== 1 ? "s" : ""} across modules`,
        actionHref:
          totalLessons === 0 && modules.length > 0
            ? `/educator/courses/${id}/modules/${modules[0].id}`
            : undefined,
        actionLabel: totalLessons === 0 && modules.length > 0 ? "Add lesson" : undefined,
      },
    ];
    return checks;
  }, [id, modules, totalLessons, course]);

  const pendingChecks = readinessChecks.filter((check) => !check.met).length;
  const readinessMet = pendingChecks === 0;

  // --------------------------------------------------
  // Validation error formatting
  // --------------------------------------------------

  const formatValidationErrors = (errors: PublishValidationError): string => {
    const messages: string[] = [];
    if (errors.missing_title) messages.push("Course title is required");
    if (errors.missing_description) messages.push("Course description is required");
    if (errors.missing_category) messages.push("A category must be selected");
    if (errors.missing_modules) messages.push("At least one module is required");
    if (errors.missing_lessons) messages.push("At least one lesson is required in a module");
    return messages.join("\n");
  };

  // --------------------------------------------------
  // Auth/loading
  // --------------------------------------------------

  if (!isAuthenticated || activeRole !== "educator") {
    return null;
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="animate-pulse space-y-6">
            <div className="h-8 w-56 rounded-lg bg-[#E2E8F0]" />
            <div className="h-40 rounded-[12px] bg-[#E2E8F0]" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="h-24 rounded-[12px] bg-[#E2E8F0]" />
              <div className="h-24 rounded-[12px] bg-[#E2E8F0]" />
              <div className="h-24 rounded-[12px] bg-[#E2E8F0]" />
            </div>
            <div className="h-64 rounded-[12px] bg-[#E2E8F0]" />
          </div>
        </div>
      </div>
    );
  }

  const submitDisabled = submitting || !readinessMet;
  const submitButton = (label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={handleSubmitForInstitutionReview}
      disabled={submitDisabled}
      title={
        !readinessMet
          ? "Complete all publishing readiness checks before submitting"
          : undefined
      }
      className={cn(buttonBase, STITCH.primary)}
    >
      {submitting ? <Loader2 size={16} className="animate-spin" /> : icon}
      {submitting ? "Submitting..." : label}
    </button>
  );

  // --------------------------------------------------
  // Main page — Stitch screen 3 (Course Editor Overview)
  // --------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Page heading — AppShell provides the sidebar/topbar. The
          CourseSubNav below is the course-local tab nav, not a sidebar. */}
      <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-5">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/educator/courses"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[#64748B] transition-all hover:border-[#FF7A00]/40 hover:bg-[#FFF7ED] hover:text-[#C2410C]"
              aria-label="Back to my courses"
            >
              <ArrowLeft size={18} />
            </Link>

            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary-hover">
                AdadiNEXT · Educator Suite · Curriculum Core
              </p>
              <h1 className="truncate text-[28px] leading-[36px] font-bold tracking-tight text-[#1E293B]">
                {course?.title || "Course Management"}
              </h1>
              {providerLine && (
                <p className="truncate text-sm text-[#64748B]">
                  {providerLine}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Unpublished courses 404 on the public detail route
                (server-rendered, no auth token); the preview route is the
                authorized way for the owner to see the course as learners
                will. Published courses redirect from preview to public. */}
            <Link
              href={ROUTES.COURSE_PREVIEW(id)}
              className={STITCH.secondary}
            >
              <Eye size={15} />
              <span className="hidden sm:inline">Preview</span>
            </Link>
            {canEdit ? (
              <Link
                href={`/educator/courses/${id}/edit`}
                className={STITCH.secondary}
              >
                <Pencil size={15} />
                <span className="hidden sm:inline">Edit Course Details</span>
                <span className="sm:hidden">Edit</span>
              </Link>
            ) : (
              <span
                className={cn(STITCH.secondary, "cursor-not-allowed opacity-50")}
                title="Course details are locked while the course is not a draft or awaiting revision"
              >
                <Lock size={15} />
                <span className="hidden sm:inline">Edit Course Details</span>
                <span className="sm:hidden">Edit</span>
              </span>
            )}
          </div>
      </div>

      <main className="space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm">
          <Link
            href="/educator/courses"
            className="font-medium text-[#64748B] transition hover:text-[#C2410C]"
          >
            My Courses
          </Link>
          <ChevronRight size={14} className="text-[#CBD5E1]" />
          <span className="font-medium text-[#1E293B]">
            {course?.title || "Course Management"}
          </span>
        </div>

        {/* Alerts */}
        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-[12px] border border-[#DC2626]/25 bg-white p-4 text-[#DC2626]"
          >
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#1E293B]">Something went wrong</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{error}</p>
            </div>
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
            <p className="flex-1 text-sm font-semibold text-[#1E293B]">{success}</p>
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

        {/* Stitch screen 9 — submission success (real status + real date only) */}
        {submittedAt && isUnderReview && (
          <div className="mb-6 overflow-hidden rounded-[12px] border border-[#059669]/30 bg-white shadow-sm">
            <div className="flex items-start gap-4 p-5 sm:p-6">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#059669] text-white">
                <Check size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">
                  Course submitted for review
                </h2>
                <p className="mt-1 text-sm leading-6 text-[#475569]">
                  Submitted {formatDate(submittedAt)}. Your course is now
                  awaiting institution review. You can track its progress in
                  the Review tab.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("review")}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#C2410C] hover:underline"
                >
                  Track review
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Course-local sub-navigation (Stitch Educator Suite nav) */}
        <CourseSubNav
          active={activeTab}
          onChange={(tab) => setActiveTab(tab as ManageTab)}
          items={[
            { id: "overview", label: "Overview", icon: <BookOpen size={15} /> },
            {
              id: "curriculum",
              label: "Curriculum",
              icon: <Layers size={15} />,
              badge: modules.length,
            },
            { id: "review", label: "Review", icon: <Clock size={15} /> },
            { id: "history", label: "History", icon: <History size={15} /> },
          ]}
        />

        {/* ================= OVERVIEW (Stitch screens 3 + 13) ================= */}
        {activeTab === "overview" && (
          <div className="mt-6 space-y-6">
            {/* Status card */}
            <section className="relative overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-sm">
              <div className="absolute left-0 top-0 h-full w-1 bg-[#FF7A00]" />
              <div className="p-5 sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  {uploadedCoverSrc && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={uploadedCoverSrc}
                      alt={`${course?.title ?? "Course"} cover`}
                      onError={onUploadedCoverError}
                      className="aspect-video w-full shrink-0 rounded-[12px] border border-[#E2E8F0] object-cover sm:w-44"
                    />
                  )}
                  <div>
                    <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      <GraduationCap size={15} />
                      Course status
                    </div>
                    <StatusBadge status={courseStatus as CourseStatus} size="md" />
                    {course?.updated_at && (
                      <p className="mt-2 text-xs text-[#64748B]">
                        Last updated {formatDate(course.updated_at)}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row">
                    {courseStatus === "draft" &&
                      submitButton(course?.provider_type === "independent" ? "Submit for Platform Review" : "Submit for Institution Review", <Send size={16} />)}
                    {courseStatus === "revision_required" &&
                      submitButton(course?.provider_type === "independent" ? "Resubmit for Platform Review" : "Resubmit for Institution Review", <RefreshCw size={16} />)}
                    {isUnderReview && (
                      <>
                        <div className="inline-flex items-center gap-2 rounded-[12px] border border-[#D97706]/30 bg-[#D97706]/5 px-4 py-2.5 text-sm font-semibold text-[#D97706]">
                          <Clock size={16} />
                          {getCourseStatusLabel(courseStatus)}
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowWithdrawModal(true)}
                          disabled={submitting}
                          className={cn(buttonBase, STITCH.secondary)}
                        >
                          <Undo2 size={16} />
                          Withdraw from review
                        </button>
                      </>
                    )}
                    {courseStatus === "published" && (
                      <div className="inline-flex items-center gap-2 rounded-[12px] border border-[#059669]/30 bg-[#059669]/5 px-4 py-2.5 text-sm font-semibold text-[#059669]">
                        <CheckCircle2 size={16} />
                        Published
                      </div>
                    )}
                    {courseStatus === "rejected" && (
                      <div className="inline-flex items-center gap-2 rounded-[12px] border border-[#DC2626]/30 bg-[#DC2626]/5 px-4 py-2.5 text-sm font-semibold text-[#DC2626]">
                        <AlertCircle size={16} />
                        Rejected
                      </div>
                    )}
                    {courseStatus === "archived" && (
                      <div className="inline-flex items-center gap-2 rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-[#64748B]">
                        <Lock size={16} />
                        Archived
                      </div>
                    )}
                  </div>

                  {/* Lifecycle actions — delete / archive, only where the
                      backend allows them. Delete is blocked by the backend
                      for awaiting-review (withdraw first) and for
                      published / enrolled courses (archive instead). */}
                  {courseStatus !== "archived" && (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-4">
                      {(courseStatus === "draft" ||
                        courseStatus === "revision_required" ||
                        courseStatus === "rejected") && (
                        <button
                          type="button"
                          onClick={() => setShowDeleteCourseModal(true)}
                          disabled={submitting}
                          className="inline-flex items-center gap-2 rounded-[12px] border border-[#DC2626]/30 bg-white px-4 py-2 text-sm font-semibold text-[#DC2626] transition hover:bg-[#DC2626]/5 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                          Delete course
                        </button>
                      )}
                      {courseStatus !== "draft" && !isUnderReview && (
                        <button
                          type="button"
                          onClick={() => setShowArchiveCourseModal(true)}
                          disabled={submitting}
                          className="inline-flex items-center gap-2 rounded-[12px] border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#1E293B] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Archive size={15} />
                          Archive course
                        </button>
                      )}
                      <span className="self-center text-xs text-[#64748B]">
                        {isUnderReview
                          ? "Withdraw from review to edit or delete this course."
                          : courseStatus === "published"
                            ? "Published courses can only be archived — enrollments, progress and history are preserved."
                            : "Archiving preserves enrollments, progress, certificates and review history."}
                      </span>
                    </div>
                  )}
                </div>

                {/* Feedback — Stitch screen 11 / 14 (real feedback only) */}
                {(courseStatus === "revision_required" ||
                  courseStatus === "rejected") &&
                  reviewFeedback && (
                    <div className="mt-5 rounded-[12px] border border-[#D97706]/30 bg-[#D97706]/[0.04] p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#D97706]/10 text-[#D97706]">
                          <AlertCircle size={17} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-[#1E293B]">
                            {courseStatus === "rejected"
                              ? "Why this course was rejected"
                              : "Revision Required — Review Feedback"}
                          </h3>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-[#475569]">
                            {reviewFeedback}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {canEdit && (
                              <Link
                                href={`/educator/courses/${id}/edit`}
                                className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#FF7A00] px-3 py-1.5 text-xs font-bold text-[#1E293B]"
                              >
                                <Pencil size={13} />
                                Edit course details
                              </Link>
                            )}
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => setActiveTab("curriculum")}
                                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#1E293B]"
                              >
                                <Layers size={13} />
                                Edit curriculum
                              </button>
                            )}
                            {!canEdit && (
                              <span className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#64748B] ring-1 ring-[#E2E8F0]">
                                <Lock size={13} />
                                Editing is locked for rejected courses
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                <div className="mt-5 border-t border-[#E2E8F0] pt-4">
                  {courseStatus === "draft" && (
                    <p className="text-sm leading-6 text-[#475569]">
                      Your course is a draft. Complete your modules and lessons,
                      then submit it for review when you&apos;re ready.
                    </p>
                  )}
                  {courseStatus === "revision_required" && (
                    <p className="text-sm leading-6 text-[#475569]">
                      Make the requested changes, update your course content, and
                      resubmit it for review.
                    </p>
                  )}
                  {isUnderReview && (
                    <p className="text-sm leading-6 text-[#475569]">
                      Your course is being reviewed. Editing modules, lessons, and
                      materials is disabled until the review is complete.
                    </p>
                  )}
                  {courseStatus === "published" && (
                    <p className="text-sm leading-6 text-[#475569]">
                      Your course is published and available to learners.
                      Content editing is locked while it is published — archive
                      it from this page if you need to take it down.
                    </p>
                  )}
                  {courseStatus === "rejected" && (
                    <p className="text-sm leading-6 text-[#475569]">
                      This course has been rejected. Rejected courses cannot
                      be edited — there is no resubmission path for a rejected
                      course. You can delete it or archive it from this page.
                    </p>
                  )}
                  {courseStatus === "archived" && (
                    <p className="text-sm leading-6 text-[#475569]">
                      This course is archived. Content management is currently
                      disabled.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Statistics — real counts only (Stitch screen 3) */}
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                {
                  label: "Modules",
                  value: modules.length,
                  sub: "Course sections",
                  icon: <Layers size={20} />,
                  accent: "bg-[#FFF7ED] text-[#C2410C]",
                },
                {
                  label: "Lessons",
                  value: totalLessons,
                  sub: "Learning sessions",
                  icon: <BookOpen size={20} />,
                  accent: "bg-[#4F46E5]/10 text-[#4F46E5]",
                },
                {
                  label: "Materials",
                  value: totalMaterials,
                  sub: "Resources attached",
                  icon: <FileText size={20} />,
                  accent: "bg-[#059669]/10 text-[#059669]",
                },
                {
                  label: "Total Duration",
                  value: totalDurationMin > 0 ? formatDuration(totalDurationMin) : "—",
                  sub: totalDurationMin > 0 ? "Across all lessons" : "No lesson durations set",
                  icon: <Clock size={20} />,
                  accent: "bg-[#D97706]/10 text-[#D97706]",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-[#475569]">{stat.label}</p>
                    <span className={cn("flex h-9 w-9 items-center justify-center rounded-[8px]", stat.accent)}>
                      {stat.icon}
                    </span>
                  </div>
                  <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">{stat.sub}</p>
                </div>
              ))}
            </section>

            {/* Instructor & institution — real API names only */}
            {course && (
              <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
                <h3 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">
                  Instructor &amp; institution
                </h3>
                <div className="mt-4">
                  <InstructorInstitutionCard
                    educatorName={course.educator_name}
                    institutionName={course.institution_name}
                  />
                </div>
                <p className="mt-4 text-xs leading-5 text-[#64748B]">
                  The course API returns the instructor and institution names
                  only — no avatar, bio, logo or description is available.
                </p>
              </section>
            )}

            {/* Published overview — Stitch screen 13, real fields only */}
            {courseStatus === "published" && course && (
              <section className="rounded-[12px] border border-[#059669]/30 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#059669]/10 text-[#059669]">
                    <CheckCircle2 size={16} />
                  </span>
                  <h3 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">
                    Published Course Overview
                  </h3>
                  <span className="ml-auto rounded-full bg-[#059669] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                    Live &amp; Enrolling
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className="rounded-[12px] bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0]">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      <Users size={13} /> {t("students.statLabel")}
                    </p>
                    {/* students_count is populated by the backend
                        (active + completed enrollments) on the course
                        detail response. */}
                    <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                      {(course.students_count ?? 0).toLocaleString()}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {t("students.statCaption")}
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0]">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      <Star size={13} /> Rating
                    </p>
                    <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                      {averageRating !== null
                        ? averageRating.toFixed(1)
                        : "—"}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {reviews.length > 0
                        ? `${reviews.length} review${reviews.length !== 1 ? "s" : ""}`
                        : "No reviews yet"}
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0]">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Price</p>
                    <p className="mt-1 text-[28px] leading-[36px] font-bold text-[#1E293B]">
                      {formatPrice(course.price, course.currency)}
                    </p>
                  </div>
                  <div className="rounded-[12px] bg-[#F8FAFC] p-4 ring-1 ring-[#E2E8F0]">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Level</p>
                    <p className="mt-1 text-[28px] leading-[36px] font-bold capitalize text-[#1E293B]">
                      {course.level}
                    </p>
                  </div>
                </div>
                <Link
                  href={ROUTES.COURSE_PREVIEW(id)}
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#C2410C] hover:underline"
                >
                  <Eye size={15} />
                  {courseStatus === "published"
                    ? "View public course page"
                    : "Preview course page"}
                </Link>
              </section>
            )}

            {/* Enrolled Learners — real roster from
                GET /courses/:id/students (owner-only; name, status,
                enrolled date, progress percent; no email/phone). */}
            <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#FFF7ED] text-[#C2410C]">
                  <Users size={16} />
                </span>
                <h3 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">{t("students.title")}</h3>
                {!studentsLoading && !studentsError && (
                  <span className="rounded-full bg-[#FFEDD5] px-2.5 py-0.5 text-xs font-bold text-[#9A3412]">
                    {studentCounts.all.toLocaleString()}
                  </span>
                )}
                <div className="ms-auto flex flex-wrap gap-1.5">
                  {(
                    [
                      ["all", "status.all"],
                      ["active", "status.active"],
                      ["completed", "status.completed"],
                      ["withdrawn", "status.withdrawn"],
                    ] as const
                  ).map(([value, labelKey]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setStudentStatusFilter(value)}
                      aria-pressed={studentStatusFilter === value}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-bold transition-colors",
                        studentStatusFilter === value
                          ? "bg-[#1E293B] text-white"
                          : "bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]",
                      )}
                    >
                      {t(labelKey)} · {studentCounts[value].toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {studentsLoading ? (
                <div className="mt-4 space-y-2" aria-label={t("students.loading")}>
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-14 animate-pulse rounded-[12px] bg-[#F1F5F9]"
                    />
                  ))}
                </div>
              ) : studentsError ? (
                <div className="mt-4 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-6 text-center">
                  <p className="text-sm font-bold text-[#991B1B]">{t("students.loadErrorTitle")}</p>
                  <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#7F1D1D]">
                    {studentsError}
                  </p>
                  <button
                    type="button"
                    onClick={fetchModules}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-[8px] border border-[#FECACA] bg-white px-3 py-1.5 text-sm font-bold text-[#991B1B] transition-colors hover:bg-[#FEF2F2]"
                  >
                    <RefreshCw size={14} /> {t("common.tryAgain")}
                  </button>
                </div>
              ) : visibleStudents.length === 0 ? (
                <div className="mt-4 rounded-[12px] border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-4 py-8 text-center">
                  <p className="text-sm font-bold text-[#1E293B]">
                    {students.length === 0
                      ? t("students.emptyTitle")
                      : t("students.emptyStatusTitle")}
                  </p>
                  <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#475569]">
                    {students.length === 0
                      ? t("students.emptyBody")
                      : t("students.emptyStatusBody")}
                  </p>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-[#E2E8F0]">
                  {visibleStudents.map((student) => (
                    <li
                      key={student.enrollment_id}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFEDD5] text-sm font-bold text-[#9A3412]">
                        {(student.learner_name || "L").trim().charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#1E293B]">
                          {student.learner_name || t("role.learner")}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {t("students.enrolledOn", { date: formatDate(student.enrolled_at) })}
                          {student.completed_at
                            ? ` · ${t("students.completedOn", { date: formatDate(student.completed_at) })}`
                            : ""}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide",
                          student.status === "completed" &&
                            "bg-[#D1FAE5] text-[#047857]",
                          student.status === "active" &&
                            "bg-[#EEF2FF] text-[#4F46E5]",
                          student.status !== "completed" &&
                            student.status !== "active" &&
                            "bg-[#F1F5F9] text-[#64748B]",
                        )}
                      >
                        {student.status === "completed"
                          ? t("status.completed")
                          : student.status === "active"
                            ? t("status.active")
                            : t("status.withdrawn")}
                      </span>
                      <div className="flex w-32 items-center gap-2">
                        <div
                          className="h-2 flex-1 overflow-hidden rounded-full bg-[#E2E8F0]"
                          role="progressbar"
                          aria-valuenow={student.progress}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={t("students.progressLabel", { name: student.learner_name || t("role.learner") })}
                        >
                          <div
                            className="h-full rounded-full bg-[#FF7A00] transition-all duration-300"
                            style={{
                              width: `${Math.min(100, Math.max(0, student.progress))}%`,
                            }}
                          />
                        </div>
                        <span className="w-9 text-end text-xs font-bold text-[#475569]">
                          {student.progress}%
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Metadata & access — real course record fields only. No
                entitlements section: entitlements endpoints are
                admin-only and no entitlements UI is shown to educators. */}
            {course && (
              <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
                <h3 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">
                  Metadata &amp; Access
                </h3>
                <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Age range
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-[#1E293B]">
                      {skillsStage
                        ? `${skillsStage.ageRange} — ${skillsStage.label}`
                        : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Slug
                    </dt>
                    <dd className="mt-1 break-all font-mono text-xs text-[#1E293B]">
                      {course.slug || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Access
                    </dt>
                    <dd className="mt-1 text-sm font-semibold capitalize text-[#1E293B]">
                      {course.access_type === "premium"
                        ? `Premium — ${formatPrice(course.price, course.currency)}`
                        : "Free"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Level
                    </dt>
                    <dd className="mt-1 text-sm font-semibold capitalize text-[#1E293B]">
                      {course.level || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Created
                    </dt>
                    <dd className="mt-1 text-sm text-[#475569]">
                      {course.created_at ? formatDate(course.created_at) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                      Last updated
                    </dt>
                    <dd className="mt-1 text-sm text-[#475569]">
                      {course.updated_at ? formatDate(course.updated_at) : "—"}
                    </dd>
                  </div>
                </dl>
              </section>
            )}

            {/* How reapproval works (all_changes policy) — changes to
                approved content are never applied silently: the backend
                has no course versioning, so a published course cannot
                be edited at all, and a draft / revision-required course
                is reviewed again in full when resubmitted. */}
            <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
              <h3 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">
                How editing &amp; reapproval work
              </h3>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-[#475569]">
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF7A00]" />
                  <span>
                    <strong className="font-semibold text-[#1E293B]">Draft or revision-required:</strong>{" "}
                    edit freely — course details, modules, lessons and
                    materials. Resubmitting sends the whole course back
                    through institution review, then platform approval.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF7A00]" />
                  <span>
                    <strong className="font-semibold text-[#1E293B]">Awaiting review:</strong>{" "}
                    editing is locked. Withdraw the course to edit it, then
                    resubmit.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF7A00]" />
                  <span>
                    <strong className="font-semibold text-[#1E293B]">Published:</strong>{" "}
                    editing is locked and the published version never changes
                    silently. Create a new draft version to edit it — the new
                    version needs approval before it replaces the published one,
                    and learners stay on the version they enrolled in.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF7A00]" />
                  <span>
                    <strong className="font-semibold text-[#1E293B]">Rejected:</strong>{" "}
                    cannot be edited or resubmitted directly. Create a new
                    draft version from the rejected version and submit it again.
                  </span>
                </li>
              </ul>
            </section>

            {(courseStatus === "draft" || courseStatus === "revision_required") && (
              <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
                <ReadinessChecklist checks={readinessChecks} courseId={id} />
                {pendingChecks > 0 && (
                  <div className="mt-4 rounded-[12px] border border-[#DC2626]/25 bg-[#DC2626]/[0.03] p-4">
                    <p className="text-sm font-bold text-[#1E293B]">
                      Cannot submit for review yet
                    </p>
                    <p className="mt-1 text-sm leading-6 text-[#DC2626]">
                      Complete the {pendingChecks} remaining requirement
                      {pendingChecks !== 1 ? "s" : ""} above before submitting
                      your course for review. The submit button stays disabled
                      until all checks pass.
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setActiveTab("review")}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#C2410C] hover:underline"
                >
                  Go to Review
                  <ChevronRight size={14} />
                </button>
              </section>
            )}

            {(courseStatus === "published" || courseStatus === "rejected") && (
              <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
                <h3 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">
                  {courseStatus === "published"
                    ? "Edit this course"
                    : "Start over from the rejected version"}
                </h3>
                <p className="mt-1 text-sm leading-6 text-[#475569]">
                  {courseStatus === "published"
                    ? "This version is published and immutable. A new draft version is cloned from it; your learners keep learning the published version until the new one is approved."
                    : "The rejected version is immutable. A new draft version is cloned from it so you can fix the feedback and submit again."}
                </p>
                {versions.length > 0 && (
                  <p className="mt-2 text-sm text-[#475569]">
                    Versions:{" "}
                    {versions
                      .map((v) => `v${v.version_number} (${v.status})`)
                      .join(" · ")}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleCreateNewDraftVersion}
                  disabled={submitting}
                  className={`${STITCH.primary} mt-4`}
                >
                  Create a new draft version
                </button>
              </section>
            )}

            {/* Bottom guidance */}
            <div className="flex items-start gap-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#F8FAFC] text-[#64748B] ring-1 ring-[#E2E8F0]">
                <GraduationCap size={16} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#1E293B]">
                  Keep your curriculum organized
                </p>
                <p className="mt-1 text-xs leading-5 text-[#475569]">
                  Organize content into modules, add lessons inside each module, and
                  attach learning materials to lessons. Once your course is ready,
                  submit it for institution review.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================= CURRICULUM (Stitch screen 4) ================= */}
        {activeTab === "curriculum" && (
          <div className="mt-6">
            <CurriculumBuilder
              courseId={id}
              modules={modules}
              lessonsByModule={lessonsByModule}
              materialsByLesson={materialsByLesson}
              materialsLoading={materialsLoading}
              canEdit={canEdit}
              submitting={submitting}
              showModuleForm={showModuleForm}
              editingModuleId={editingModuleId}
              moduleForm={moduleForm}
              setModuleForm={setModuleForm}
              openCreateModuleForm={openCreateModuleForm}
              openEditModuleForm={openEditModuleForm}
              closeModuleForm={closeModuleForm}
              handleModuleSubmit={handleModuleSubmit}
              handleDeleteModule={handleDeleteModule}
              onMoveModule={handleMoveModule}
              onMoveLesson={handleMoveLesson}
              selectedLesson={selectedLesson}
              setSelectedLesson={setSelectedLesson}
              handleCreateMaterial={handleCreateMaterial}
              handleUploadMaterial={handleUploadMaterial}
              handleRemoveMaterial={handleRemoveMaterial}
            />
          </div>
        )}

        {/* ================= REVIEW (Stitch screens 7, 8, 10, 11, 12) ================= */}
        {activeTab === "review" && (
          <div className="mt-6 space-y-6">
            <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-[22px] leading-[30px] font-bold text-[#1E293B]">
                Review Tracking
              </h2>
              <p className="mt-1 text-sm leading-6 text-[#475569]">
                Follow your course through the review pipeline. Stages are
                driven by the real course status.
              </p>
              <div className="mt-6">
                <ReviewPipeline
                  status={courseStatus}
                  reviewFeedback={reviewFeedback}
                  reviewedAt={course?.reviewed_at}
                  reviewedBy={course?.reviewed_by}
                  reviewDecision={course?.review_decision}
                />
              </div>
            </section>

            {(courseStatus === "draft" || courseStatus === "revision_required") && (
              <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
                <ReadinessChecklist checks={readinessChecks} courseId={id} />
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                  {courseStatus === "draft" &&
                    submitButton(course?.provider_type === "independent" ? "Submit for Platform Review" : "Submit for Institution Review", <Send size={16} />)}
                  {courseStatus === "revision_required" &&
                    submitButton(course?.provider_type === "independent" ? "Resubmit for Platform Review" : "Resubmit for Institution Review", <RefreshCw size={16} />)}
                  {!readinessMet && (
                    <p className="text-sm text-[#DC2626]">
                      Submit is disabled until all {readinessChecks.length}{" "}
                      readiness checks pass.
                    </p>
                  )}
                </div>
              </section>
            )}

            {(courseStatus === "revision_required" || courseStatus === "rejected") &&
              reviewFeedback && (
                <section className="rounded-[12px] border border-[#D97706]/30 bg-white p-5 shadow-sm sm:p-6">
                  <h3 className="text-[18px] leading-[26px] font-bold text-[#1E293B]">
                    {courseStatus === "rejected"
                      ? "Rejected — Resolution"
                      : "Revision Required — Feedback"}
                  </h3>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#475569]">
                    {reviewFeedback}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {canEdit && (
                      <Link
                        href={`/educator/courses/${id}/edit`}
                        className={STITCH.primary}
                      >
                        <Pencil size={15} />
                        Edit course details
                      </Link>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setActiveTab("curriculum")}
                        className={STITCH.secondary}
                      >
                        <Layers size={15} />
                        Edit curriculum
                      </button>
                    )}
                    <Link href="/educator/courses" className={STITCH.secondary}>
                      Back to My Courses
                    </Link>
                  </div>
                  {courseStatus === "rejected" && (
                    <>
                      <p className="mt-4 text-sm leading-6 text-[#475569]">
                        Rejected courses cannot be edited directly. Create a
                        new draft version from the rejected version — the
                        rejected version stays immutable — edit it, and submit
                        it for review again.
                      </p>
                      <button
                        type="button"
                        onClick={handleCreateNewDraftVersion}
                        disabled={submitting}
                        className={`${STITCH.primary} mt-4`}
                      >
                        Create a new draft version
                      </button>
                    </>
                  )}
                </section>
              )}

            {isUnderReview && (
              <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
                <p className="text-sm leading-6 text-[#475569]">
                  {courseStatus === "pending_review"
                    ? course?.provider_type === "independent"
                      ? "Your course is awaiting platform approval. Editing is disabled until the review is complete."
                      : "Your course has been approved by your institution and is awaiting platform approval. Editing is disabled until the review is complete."
                    : "Your course is awaiting institution review. Editing is disabled until the review is complete."}
                </p>
              </section>
            )}
          </div>
        )}

        {/* ================= HISTORY (Stitch screen 15) ================= */}
        {activeTab === "history" && (
          <div className="mt-6">
            <section className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
              <ReviewHistoryTimeline
                history={reviewHistory}
                loading={historyLoading}
                error={historyError}
                onRetry={fetchReviewHistory}
              />
            </section>
          </div>
        )}

        {/* Confirmation Modals — Stitch screens 8 + 12 (real submit call) */}
        <ConfirmationModal
          isOpen={showSubmitModal}
          onClose={() => setShowSubmitModal(false)}
          onConfirm={handleSubmitConfirm}
          title="Submit Course for Institution Review"
          message={
            `Are you sure you want to ${courseStatus === "revision_required" ? "resubmit" : "submit"} this course for institution review?\n\nBefore submitting, make sure:`
          }
          items={[
            "Title and description are filled in",
            "A category is selected",
            "At least one module has at least one lesson",
          ]}
          confirmLabel={courseStatus === "revision_required" ? "Resubmit" : "Submit"}
          cancelLabel="Cancel"
          variant="primary"
          loading={submitting}
          icon="warning"
        />

        {showDeleteModuleModal && (
          <ConfirmationModal
            isOpen={true}
            onClose={() => setShowDeleteModuleModal(null)}
            onConfirm={() => handleDeleteModuleConfirm(showDeleteModuleModal)}
            title="Delete Module"
            message="Delete this module and all its lessons? This action cannot be undone."
            confirmLabel="Delete"
            cancelLabel="Cancel"
            variant="danger"
            loading={submitting}
            icon="error"
          />
        )}

        {showDeleteMaterialModal && (
          <ConfirmationModal
            isOpen={true}
            onClose={() => setShowDeleteMaterialModal(null)}
            onConfirm={() =>
              handleDeleteMaterialConfirm(
                showDeleteMaterialModal.moduleId,
                showDeleteMaterialModal.lessonId,
                showDeleteMaterialModal.materialId,
              )
            }
            title="Remove Material"
            message="Are you sure you want to remove this learning material?"
            confirmLabel="Remove"
            cancelLabel="Cancel"
            variant="danger"
            loading={submitting}
            icon="error"
          />
        )}

        {/* Withdraw from review — back to draft */}
        <ConfirmationModal
          isOpen={showWithdrawModal}
          onClose={() => setShowWithdrawModal(false)}
          onConfirm={handleWithdrawConfirm}
          title="Withdraw course from review"
          message="Withdraw this course from review and return it to draft? You will be able to edit it and resubmit when ready. The withdrawal is recorded in the review history."
          confirmLabel="Withdraw"
          cancelLabel="Cancel"
          variant="primary"
          loading={submitting}
          icon="warning"
        />

        {/* Delete course — backend rules apply */}
        <ConfirmationModal
          isOpen={showDeleteCourseModal}
          onClose={() => setShowDeleteCourseModal(false)}
          onConfirm={handleDeleteCourseConfirm}
          title="Delete course"
          message="Delete this course? This is a soft delete — the course is removed from your list, but enrollments, progress, certificates, reviews and history are never deleted. Courses with enrollments cannot be deleted and must be archived instead."
          confirmLabel="Delete"
          cancelLabel="Cancel"
          variant="danger"
          loading={submitting}
          icon="error"
        />

        {/* Archive course */}
        <ConfirmationModal
          isOpen={showArchiveCourseModal}
          onClose={() => setShowArchiveCourseModal(false)}
          onConfirm={handleArchiveCourseConfirm}
          title="Archive course"
          message="Archive this course? It will no longer be available to learners, but enrollments, progress, certificates, reviews and review history are preserved."
          confirmLabel="Archive"
          cancelLabel="Cancel"
          variant="primary"
          loading={submitting}
          icon="warning"
        />
      </main>
    </div>
  );
}
