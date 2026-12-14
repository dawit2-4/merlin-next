"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, Pencil, Star, X } from "lucide-react";
import { useAuth } from "@/store/AuthContext";
import { courseService } from "@/features/course/services";
import { EmptyState } from "@/features/course/components";
import type { UserCourseReview } from "@/types/course";
import { ROUTES } from "@/constants/routes";
import { formatDate } from "@/utils/formatters";
import { cn } from "@/utils/cn";
import { useTranslation } from "@/i18n/LanguageContext";

function Stars({
  rating,
  onRate,
}: {
  rating: number;
  onRate?: (rating: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role={onRate ? "radiogroup" : undefined}
      aria-label={t("reviews.starsLabel", { rating })}
    >
      {[1, 2, 3, 4, 5].map((value) =>
        onRate ? (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={t("reviews.starLabel", { value })}
            onClick={() => onRate(value)}
            className="rounded p-0.5 transition-transform hover:scale-110"
          >
            <Star
              size={20}
              className={
                value <= rating
                  ? "fill-[#FF7A00] text-[#FF7A00]"
                  : "text-[#CBD5E1]"
              }
            />
          </button>
        ) : (
          <Star
            key={value}
            size={16}
            className={
              value <= rating ? "fill-[#FF7A00] text-[#FF7A00]" : "text-[#CBD5E1]"
            }
          />
        ),
      )}
    </span>
  );
}

/**
 * My Reviews — the learner's own course reviews (GET /courses/my-reviews)
 * with inline editing through the existing owner-only update endpoint.
 * There is no delete: the backend has no delete-review endpoint, so none
 * is offered.
 */
export default function StudentReviewsPage() {
  const { isAuthenticated, activeRole } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const [reviews, setReviews] = useState<UserCourseReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftRating, setDraftRating] = useState(0);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftComment, setDraftComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await courseService.listMyReviews();
      setReviews(res || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("reviews.loadError"),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push(ROUTES.LOGIN);
      return;
    }
    if (activeRole !== "student") {
      router.push(ROUTES.DASHBOARD);
      return;
    }
    fetchReviews();
  }, [isAuthenticated, activeRole, router, fetchReviews]);

  if (!isAuthenticated) return null;
  if (activeRole !== "student") return null;

  const startEditing = (review: UserCourseReview) => {
    setEditingId(review.id);
    setDraftRating(review.rating);
    setDraftTitle(review.title || "");
    setDraftComment(review.comment || "");
    setSaveError(null);
    setSavedId(null);
  };

  const saveReview = async (review: UserCourseReview) => {
    if (draftRating < 1 || draftRating > 5) {
      setSaveError(t("reviews.chooseRating"));
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await courseService.updateReview(review.id, {
        rating: draftRating,
        title: draftTitle.trim(),
        comment: draftComment.trim(),
      });
      setReviews((prev) =>
        prev.map((r) =>
          r.id === review.id
            ? {
                ...r,
                rating: updated.rating,
                title: updated.title,
                comment: updated.comment,
                updated_at: updated.updated_at,
              }
            : r,
        ),
      );
      setEditingId(null);
      setSavedId(review.id);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : t("reviews.saveError"),
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#1E293B] outline-none transition-colors focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FFEDD5]";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">{t("nav.skillsInterests")}</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{t("nav.myReviews")}</h1>
        <p className="mt-1 text-sm leading-6 text-slate-500">{t("reviews.subtitle")}</p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}{" "}
          <button type="button" onClick={fetchReviews} className="font-bold underline">{t("common.tryAgain")}</button>
        </div>
      )}

      {loading ? (
        <div className="space-y-3" aria-label={t("reviews.loading")}>
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-[12px] border border-[#E2E8F0] bg-white"
            />
          ))}
        </div>
      ) : reviews.length === 0 && !error ? (
        <EmptyState
          icon={<Star className="h-10 w-10" />}
          title={t("reviews.emptyTitle")}
          description={t("reviews.emptyBody")}
          action={
            <Link
              href={ROUTES.STUDENT_ENROLLMENTS}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] shadow-sm transition-all hover:bg-[#FF8C1A] active:scale-[0.98]"
            >
              <BookOpen size={16} />{t("nav.myEnrollments")}</Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li
              key={review.id}
              className="rounded-[12px] border border-[#E2E8F0] bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={ROUTES.COURSE_DETAIL(review.course_id)}
                    className="text-base font-bold text-[#1E293B] hover:text-[#C2410C] hover:underline"
                  >
                    {review.course_title || t("common.course")}
                  </Link>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {t("reviews.reviewedOn", { date: formatDate(review.created_at) })}
                    {review.updated_at !== review.created_at
                      ? ` · ${t("reviews.editedOn", { date: formatDate(review.updated_at) })}`
                      : ""}
                  </p>
                </div>
                {editingId !== review.id && (
                  <button
                    type="button"
                    onClick={() => startEditing(review)}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] px-3 py-1.5 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#F8FAFC]"
                  >
                    <Pencil size={14} />{t("reviews.edit")}</button>
                )}
              </div>

              {editingId === review.id ? (
                <div className="mt-4 space-y-3">
                  <div>
                    <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[#64748B]">{t("reviews.yourRating")}</p>
                    <Stars rating={draftRating} onRate={setDraftRating} />
                  </div>
                  <div>
                    <label
                      htmlFor={`review-title-${review.id}`}
                      className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#64748B]"
                    >{t("reviews.titleLabel")}</label>
                    <input
                      id={`review-title-${review.id}`}
                      className={inputClass}
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      maxLength={255}
                      placeholder={t("reviews.titlePlaceholder")}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`review-comment-${review.id}`}
                      className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#64748B]"
                    >{t("reviews.reviewLabel")}</label>
                    <textarea
                      id={`review-comment-${review.id}`}
                      className={cn(inputClass, "min-h-24 resize-y")}
                      value={draftComment}
                      onChange={(e) => setDraftComment(e.target.value)}
                      placeholder={t("reviews.commentPlaceholder")}
                    />
                  </div>
                  {saveError && (
                    <p className="rounded-[8px] border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
                      {saveError}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveReview(review)}
                      className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#FF7A00] px-4 py-2 text-sm font-bold text-[#1E293B] transition-colors hover:bg-[#FF8C1A] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {saving ? t("reviews.saving") : t("reviews.save")}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] px-4 py-2 text-sm font-bold text-[#475569] transition-colors hover:bg-[#F8FAFC] disabled:opacity-50"
                    >
                      <X size={14} />{t("common.cancel")}</button>
                  </div>
                </div>
              ) : (
                <div className="mt-3">
                  <Stars rating={review.rating} />
                  {review.title && (
                    <p className="mt-2 text-sm font-bold text-[#1E293B]">
                      {review.title}
                    </p>
                  )}
                  {review.comment && (
                    <p className="mt-1 text-sm leading-6 text-[#475569]">
                      {review.comment}
                    </p>
                  )}
                  {savedId === review.id && (
                    <p className="mt-2 text-xs font-bold text-[#047857]">{t("reviews.saved")}</p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
