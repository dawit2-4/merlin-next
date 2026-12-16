"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Copy, Link2, Trash2, Users } from "lucide-react";
import { useTranslation } from "@/i18n/LanguageContext";
import {
  parentLinkService,
  relationshipLabelKey,
  isMaxParentsError,
  type GeneratedLinkCode,
  type LinkedParent,
} from "@/features/auth/services/parentLinkService";

/**
 * Parents & guardians (learner side, on My Profile).
 *
 * The learner generates a single-use linking code (valid 24h) and
 * shares it with a parent, who redeems it on the Parent Dashboard.
 * Linked parents are listed with an unlink action. Nothing is shown
 * that the backend did not return.
 */
export const LearnerParentLinkSection: React.FC = () => {
  const { t } = useTranslation();
  const [parents, setParents] = useState<LinkedParent[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [generated, setGenerated] = useState<GeneratedLinkCode | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [confirmUnlinkId, setConfirmUnlinkId] = useState<string | null>(null);
  const [unlinkingId, setUnlinkingId] = useState<string | null>(null);
  const [unlinkError, setUnlinkError] = useState(false);

  const loadParents = useCallback(async () => {
    try {
      setParents(await parentLinkService.listMyParents());
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void loadParents();
  }, [loadParents]);

  const atMaxParents = (parents?.length ?? 0) >= 2;

  const handleGenerate = async () => {
    setGenerating(true);
    setGenerateError(null);
    setCopied(false);
    setCopyFailed(false);
    try {
      setGenerated(await parentLinkService.generateLinkCode());
    } catch (err) {
      setGenerateError(
        isMaxParentsError(err)
          ? t("parentLink.maxParentsNote")
          : t("parentLink.generateError"),
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated.code);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopyFailed(true);
    }
  };

  const handleUnlink = async (parentProfileId: string) => {
    setUnlinkingId(parentProfileId);
    setUnlinkError(false);
    try {
      await parentLinkService.unlinkParent(parentProfileId);
      setConfirmUnlinkId(null);
      await loadParents();
    } catch {
      setUnlinkError(true);
    } finally {
      setUnlinkingId(null);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <section className="rounded-[12px] bg-white border border-[#E2E8F0] p-6 sm:p-8">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FFF7ED] text-[#C2410C] ring-1 ring-[#E2E8F0]">
          <Users className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#1E293B]">
            {t("parentLink.learnerTitle")}
          </h2>
          <p className="mt-1 text-sm leading-6 text-[#64748B]">
            {t("parentLink.learnerSubtitle")}
          </p>
        </div>
      </div>

      {atMaxParents ? (
        <p className="mt-5 rounded-[8px] border border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 text-sm text-[#9A3412]">
          {t("parentLink.maxParentsNote")}
        </p>
      ) : (
        <div className="mt-5">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 rounded-[8px] bg-[#FF7A00] px-5 py-2.5 text-sm font-bold text-[#1E293B] transition-colors duration-150 hover:bg-[#FF8C1A] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            <Link2 className="h-4 w-4" aria-hidden="true" />
            {generating
              ? t("parentLink.generating")
              : generated
                ? t("parentLink.regenerate")
                : t("parentLink.generate")}
          </button>
          {generateError && (
            <p className="mt-3 rounded-[8px] border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
              {generateError}
            </p>
          )}
          {generated && (
            <div className="mt-4 rounded-[12px] border border-[#FED7AA] bg-[#FFF7ED] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#9A3412]">
                {t("parentLink.codeLabel")}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <code className="rounded-[8px] bg-white px-4 py-2 font-mono text-2xl font-extrabold tracking-[0.2em] text-[#1E293B] ring-1 ring-[#E2E8F0]">
                  {generated.code}
                </code>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-bold text-[#334155] transition-colors duration-150 hover:border-[#FF7A00] hover:text-[#C2410C] motion-reduce:transition-none"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {copied ? t("parentLink.copied") : t("parentLink.copy")}
                </button>
              </div>
              {copyFailed && (
                <p className="mt-2 text-xs text-red-600">
                  {t("parentLink.copyFailed")}
                </p>
              )}
              <p className="mt-3 text-xs leading-5 text-[#64748B]">
                {t("parentLink.expiryNote", {
                  date: new Date(generated.expires_at).toLocaleString(
                    undefined,
                    {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    },
                  ),
                })}
              </p>
            </div>
          )}
        </div>
      )}

      <h3 className="mt-7 text-sm font-bold text-[#1E293B]">
        {t("parentLink.linkedParents")}
      </h3>
      {loadError ? (
        <div className="mt-3 flex items-center gap-3 text-sm text-slate-600">
          <span>{t("parentLink.loadParentsError")}</span>
          <button
            type="button"
            onClick={() => void loadParents()}
            className="font-bold text-[#C2410C] transition-colors duration-150 hover:text-[#9A3412] motion-reduce:transition-none"
          >
            {t("common.tryAgain")}
          </button>
        </div>
      ) : parents === null ? (
        <div className="mt-3 animate-pulse h-10 rounded-[8px] bg-slate-100 motion-reduce:animate-none" />
      ) : parents.length === 0 ? (
        <p className="mt-2 text-sm text-[#64748B]">
          {t("parentLink.noLinkedParents")}
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {parents.map((parent) => (
            <li
              key={parent.parent_profile_id}
              className="rounded-[12px] border border-[#E2E8F0] px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#1E293B]">
                    {parent.display_name || t("parentLink.parentFallback")}
                    <span className="ml-2 rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[11px] font-bold text-[#C2410C] ring-1 ring-[#FED7AA]">
                      {t(relationshipLabelKey(parent.relationship_type))}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {t("parentLink.linkedOn", {
                      date: formatDate(parent.linked_at),
                    })}
                  </p>
                </div>
                {confirmUnlinkId !== parent.parent_profile_id && (
                  <button
                    type="button"
                    onClick={() => setConfirmUnlinkId(parent.parent_profile_id)}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2E8F0] px-3 py-1.5 text-xs font-bold text-[#64748B] transition-colors duration-150 hover:border-red-200 hover:text-red-600 motion-reduce:transition-none"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t("parentLink.unlink")}
                  </button>
                )}
              </div>
              {confirmUnlinkId === parent.parent_profile_id && (
                <div className="mt-3 rounded-[8px] border border-red-100 bg-red-50 px-3 py-2.5">
                  <p className="text-sm font-bold text-red-700">
                    {t("parentLink.unlinkConfirmTitle")}
                  </p>
                  <p className="mt-0.5 text-xs text-red-600">
                    {t("parentLink.unlinkParentConfirmBody")}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      disabled={unlinkingId === parent.parent_profile_id}
                      onClick={() => void handleUnlink(parent.parent_profile_id)}
                      className="rounded-[8px] bg-red-600 px-3 py-1.5 text-xs font-bold text-white transition-colors duration-150 hover:bg-red-700 disabled:opacity-50 motion-reduce:transition-none"
                    >
                      {unlinkingId === parent.parent_profile_id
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
            </li>
          ))}
        </ul>
      )}
      {unlinkError && (
        <p className="mt-3 rounded-[8px] border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">
          {t("parentLink.unlinkError")}
        </p>
      )}
    </section>
  );
};
