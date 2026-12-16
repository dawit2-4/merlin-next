"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Award, BookOpen, CheckCircle2, Link2, Trash2 } from "lucide-react";
import { DASHBOARD_VIEW_NAV } from "@/config/navigation";
import { useDashboardNav } from "@/components/layout/DashboardNavContext";
import { EmptyState } from "@/features/course/components";
import { useTranslation } from "@/i18n/LanguageContext";
import type { TranslationKey } from "@/i18n/en";
import {
  parentLinkService,
  parentLinkErrorKey,
  relationshipLabelKey,
  RELATIONSHIP_TYPES,
  type LinkedChild,
  type RelationshipType,
} from "@/features/auth/services/parentLinkService";

/**
 * Parent Dashboard.
 *
 * A parent links to a learner by entering the single-use code the
 * learner generated from their profile; linked learners are then shown
 * with read-only course progress (name + progress only, enforced by the
 * backend). No data is invented: everything rendered comes from
 * GET /auth/profiles/parent/me/children.
 */
export const ParentDashboardScreen: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("overview");

  // Publish this screen's navigation to the shared AppShell. The shell
  // renders the sidebar; this screen keeps owning its view state.
  const activeTabLabel =
    DASHBOARD_VIEW_NAV.parent!.find((item) => item.key === activeTab)?.label ??
    "Overview";
  useDashboardNav({
    items: DASHBOARD_VIEW_NAV.parent!,
    activeKey: activeTab,
    onSelect: (key) => setActiveTab(key),
    title: activeTabLabel,
  });

  const [children, setChildren] = useState<LinkedChild[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [code, setCode] = useState("");
  const [relationship, setRelationship] =
    useState<RelationshipType>("guardian");
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkSuccess, setLinkSuccess] = useState<string | null>(null);
  const [confirmUnlinkId, setConfirmUnlinkId] = useState<string | null>(null);
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null);
  const [unlinkError, setUnlinkError] = useState(false);

  const loadChildren = useCallback(async () => {
    try {
      setChildren(await parentLinkService.listMyChildren());
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void loadChildren();
  }, [loadChildren]);

  const handleLink = async (event: React.FormEvent) => {
    event.preventDefault();
    setLinkError(null);
    setLinkSuccess(null);
    if (!code.trim()) {
      setLinkError(t("parentLink.codeRequired"));
      return;
    }
    setLinking(true);
    try {
      const child = await parentLinkService.redeemLinkCode(code, relationship);
      setCode("");
      setLinkSuccess(
        t("parentLink.linkSuccess", {
          name: `${child.first_name} ${child.last_name}`.trim(),
        }),
      );
      await loadChildren();
    } catch (err) {
      setLinkError(t(parentLinkErrorKey(err)));
    } finally {
      setLinking(false);
    }
  };

  const handleUnlink = async (learnerProfileId: string) => {
    setUnlinkingId(learnerProfileId);
    setUnlinkError(false);
    try {
      await parentLinkService.unlinkChild(learnerProfileId);
      setConfirmUnlinkId(null);
      await loadChildren();
    } catch {
      setUnlinkError(true);
    } finally {
      setUnlinkingId(null);
    }
  };

  const statusLabelKey = (status: string): TranslationKey => {
    switch (status) {
      case "completed":
        return "parentLink.status.completed";
      case "withdrawn":
        return "parentLink.status.withdrawn";
      case "cancelled":
        return "parentLink.status.cancelled";
      case "refunded":
        return "parentLink.status.refunded";
      default:
        return "parentLink.status.active";
    }
  };

  const inputClass =
    "w-full rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm text-[#1E293B] outline-none transition-colors duration-150 focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FFEDD5] disabled:opacity-50 motion-reduce:transition-none";
  const labelClass =
    "mb-1 block text-xs font-bold uppercase tracking-wide text-[#64748B]";

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl p-6 sm:p-8 relative overflow-hidden shadow-xl">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t("parentLink.dashTitle")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {t("parentLink.dashSubtitle")}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/select-profile"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors duration-150 cursor-pointer backdrop-blur-sm motion-reduce:transition-none"
            >
              {t("shell.switchProfile")}
            </Link>
          </div>
        </div>
      </div>

      {/* Link a learner */}
      <section className="rounded-3xl bg-white border border-slate-200/80 shadow-sm p-6 sm:p-8">
        <h2 className="text-lg font-bold text-[#1E293B]">
          {t("parentLink.enterCodeTitle")}
        </h2>
        <p className="mt-1 text-sm leading-6 text-[#64748B]">
          {t("parentLink.enterCodeBody")}
        </p>
        <form
          onSubmit={handleLink}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <div>
            <label htmlFor="parent-link-code" className={labelClass}>
              {t("parentLink.codeInputLabel")}
            </label>
            <input
              id="parent-link-code"
              className={`${inputClass} font-mono uppercase tracking-[0.15em]`}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder={t("parentLink.codePlaceholder")}
              maxLength={16}
              disabled={linking}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </div>
          <div>
            <label htmlFor="parent-link-relationship" className={labelClass}>
              {t("setup.relationship")}
            </label>
            <select
              id="parent-link-relationship"
              className={inputClass}
              value={relationship}
              onChange={(e) =>
                setRelationship(e.target.value as RelationshipType)
              }
              disabled={linking}
            >
              {RELATIONSHIP_TYPES.map((type) => (
                <option key={type} value={type}>
                  {t(relationshipLabelKey(type))}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={linking}
            className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors duration-150 hover:bg-[#FF8C1A] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            {linking ? t("parentLink.linking") : t("parentLink.linkButton")}
          </button>
        </form>
        {linkError && (
          <p className="mt-4 rounded-[8px] border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
            {linkError}
          </p>
        )}
        {linkSuccess && (
          <p className="mt-4 rounded-[8px] border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-sm font-semibold text-[#047857]">
            {linkSuccess}
          </p>
        )}
      </section>

      {/* Linked learners */}
      <section>
        <h2 className="text-lg font-bold text-[#1E293B]">
          {t("parentLink.childrenTitle")}
        </h2>
        {loadError ? (
          <div className="mt-4 flex items-center gap-3 rounded-3xl bg-white border border-slate-200/80 shadow-sm p-6 text-sm text-slate-600">
            <span>{t("parentLink.loadChildrenError")}</span>
            <button
              type="button"
              onClick={() => void loadChildren()}
              className="font-bold text-[#C2410C] transition-colors duration-150 hover:text-[#9A3412] motion-reduce:transition-none"
            >
              {t("common.tryAgain")}
            </button>
          </div>
        ) : children === null ? (
          <div className="mt-4 animate-pulse h-40 rounded-3xl bg-slate-100 motion-reduce:animate-none" />
        ) : children.length === 0 ? (
          <div className="mt-4 bg-white rounded-3xl border border-slate-200/80 shadow-sm">
            <EmptyState
              title={t("parentLink.emptyTitle")}
              description={t("parentLink.emptyBody")}
            />
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {children.map((child) => {
              const fullName =
                `${child.first_name} ${child.last_name}`.trim();
              return (
                <article
                  key={child.learner_profile_id}
                  className="rounded-3xl bg-white border border-slate-200/80 shadow-sm p-6 sm:p-8"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF7ED] text-base font-extrabold text-[#C2410C] ring-1 ring-[#E2E8F0]">
                        {fullName
                          .split(" ")
                          .map((part) => part.charAt(0))
                          .slice(0, 2)
                          .join("") || "L"}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#1E293B]">
                          {fullName}
                          <span className="ml-2 rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[11px] font-bold text-[#C2410C] ring-1 ring-[#FED7AA]">
                            {t(relationshipLabelKey(child.relationship_type))}
                          </span>
                        </h3>
                        <p className="mt-0.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            {t("parentLink.completedCount", {
                              count: child.completed_courses,
                            })}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Award className="h-3.5 w-3.5" aria-hidden="true" />
                            {t("parentLink.certificatesCount", {
                              count: child.certificates,
                            })}
                          </span>
                        </p>
                      </div>
                    </div>
                    {confirmUnlinkId !== child.learner_profile_id && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmUnlinkId(child.learner_profile_id)
                        }
                        className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] px-3 py-1.5 text-xs font-bold text-[#64748B] transition-colors duration-150 hover:border-red-200 hover:text-red-600 motion-reduce:transition-none"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {t("parentLink.unlink")}
                      </button>
                    )}
                  </div>

                  {confirmUnlinkId === child.learner_profile_id && (
                    <div className="mt-4 rounded-[8px] border border-red-100 bg-red-50 px-3 py-2.5">
                      <p className="text-sm font-bold text-red-700">
                        {t("parentLink.unlinkConfirmTitle")}
                      </p>
                      <p className="mt-0.5 text-xs text-red-600">
                        {t("parentLink.unlinkChildConfirmBody")}
                      </p>
                      <div className="mt-2.5 flex gap-2">
                        <button
                          type="button"
                          disabled={unlinkingId === child.learner_profile_id}
                          onClick={() =>
                            void handleUnlink(child.learner_profile_id)
                          }
                          className="rounded-[8px] bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition-colors duration-150 hover:bg-red-700 disabled:opacity-50 motion-reduce:transition-none"
                        >
                          {unlinkingId === child.learner_profile_id
                            ? t("parentLink.unlinking")
                            : t("parentLink.unlinkConfirm")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmUnlinkId(null)}
                          className="rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#334155] transition-colors duration-150 hover:border-slate-300 motion-reduce:transition-none"
                        >
                          {t("common.cancel")}
                        </button>
                      </div>
                    </div>
                  )}

                  {child.courses.length === 0 ? (
                    <p className="mt-5 flex items-center gap-2 text-sm text-[#64748B]">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      {t("parentLink.noCourses")}
                    </p>
                  ) : (
                    <ul className="mt-5 space-y-4 border-t border-[#E2E8F0] pt-5">
                      {child.courses.map((course) => {
                        const percent = Math.max(
                          0,
                          Math.min(100, course.progress),
                        );
                        return (
                          <li key={course.enrollment_id}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-sm font-bold text-[#1E293B]">
                                {course.course_title}
                              </p>
                              <p className="text-xs font-semibold text-[#64748B]">
                                {t(statusLabelKey(course.status))}
                                {" · "}
                                {t("parentLink.progressPercent", { percent })}
                              </p>
                            </div>
                            <div
                              className="mt-2 h-2 overflow-hidden rounded-full bg-[#F1F5F9]"
                              role="progressbar"
                              aria-valuenow={percent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={course.course_title}
                            >
                              <div
                                className="h-full rounded-full bg-[#FF7A00] transition-[width] duration-150 motion-reduce:transition-none"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                            {course.certificate_number && (
                              <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#047857]">
                                <Award
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                                {t("parentLink.certificate", {
                                  number: course.certificate_number,
                                })}
                              </p>
                            )}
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
        {unlinkError && (
          <p className="mt-4 rounded-[8px] border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
            {t("parentLink.unlinkError")}
          </p>
        )}
      </section>
    </div>
  );
};
