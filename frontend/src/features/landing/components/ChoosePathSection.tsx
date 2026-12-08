"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Check,
} from "lucide-react";
import { STORAGE_KEYS } from "@/constants/storage";

export type LearningPath = "academic" | "skills";

interface ChoosePathSectionProps {
  /**
   * Optional override for the default behaviour. When provided, it is
   * called with the chosen path instead of navigating to /register.
   * The path is always stored in localStorage first.
   */
  onCreateAccountClick?: (path: LearningPath) => void;
}

/**
 * The two learning paths of AdadiNEXT: Academic Learning (grade-based,
 * AdadiNEXT-owned content) and Skills & Interests (educator-created
 * courses). Choosing a path does NOT imply an account type — a learner,
 * a parent, an educator, or an institution can start from either path.
 *
 * The choice is stored in localStorage (`adadinext_selected_path`) and
 * carried as a `?path=academic|skills` query param to /register, so the
 * register flow can carry it through to onboarding.
 */
export const ChoosePathSection: React.FC<ChoosePathSectionProps> = ({
  onCreateAccountClick,
}) => {
  const router = useRouter();

  const handleChoosePath = (path: LearningPath) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.SELECTED_PATH, path);
    }
    if (onCreateAccountClick) {
      onCreateAccountClick(path);
      return;
    }
    router.push(`/register?path=${path}`);
  };

  return (
    <section
      id="choose-path"
      className="py-16 md:py-24 bg-white border-t border-light-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-light-on-surface tracking-tight">
            Choose Your Learning Path
          </h2>
          <p className="text-base sm:text-lg text-light-on-surface-muted font-normal">
            Two ways to learn with AdadiNEXT. Pick the one that fits you —
            you can explore the other one later. Your choice does not decide
            your account type.
          </p>
        </div>

        {/* 2 Split Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* CARD 1: Academic Learning */}
          <div className="rounded-2xl border border-light-border bg-white p-8 sm:p-10 flex flex-col justify-between shadow-card hover:shadow-modal transition-shadow">
            <div>
              {/* Header with Icon */}
              <div className="flex items-center gap-3.5 mb-5">
                <div className="w-12 h-12 rounded-xl bg-indigo-tint text-indigo-accent flex items-center justify-center flex-shrink-0">
                  <BookOpen className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-light-on-surface tracking-tight">
                    Academic Learning
                  </h3>
                  <p className="text-xs font-semibold text-light-on-surface-muted uppercase tracking-wide">
                    Programme &middot; Grade &middot; Subject &middot; Topic
                  </p>
                </div>
              </div>

              <p className="text-sm sm:text-base text-light-on-surface-secondary leading-relaxed font-normal mb-6">
                Follow a structured, grade-based programme with subjects,
                topics, and learning resources, reviewed by AdadiNEXT.
              </p>

              {/* Hierarchy */}
              <ul className="space-y-2.5 mb-8 text-sm text-light-on-surface-secondary">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-success shrink-0" />
                  <span>Choose a programme and grade</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-success shrink-0" />
                  <span>Study subjects, topics, and resources</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-success shrink-0" />
                  <span>Track progress across every subject</span>
                </li>
              </ul>

              <button
                type="button"
                onClick={() => handleChoosePath("academic")}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover shadow-button transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Explore Academic Learning</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* CARD 2: Skills & Interests */}
          <div className="rounded-2xl border border-light-border bg-white p-8 sm:p-10 flex flex-col justify-between shadow-card hover:shadow-modal transition-shadow">
            <div>
              {/* Header with Icon */}
              <div className="flex items-center gap-3.5 mb-5">
                <div className="w-12 h-12 rounded-xl bg-primary-tint text-on-primary-tint flex items-center justify-center flex-shrink-0">
                  <GraduationCap className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-2xl font-extrabold text-light-on-surface tracking-tight">
                    Skills &amp; Interests
                  </h3>
                  <p className="text-xs font-semibold text-light-on-surface-muted uppercase tracking-wide">
                    Course &middot; Module &middot; Lesson &middot; Materials
                  </p>
                </div>
              </div>

              <p className="text-sm sm:text-base text-light-on-surface-secondary leading-relaxed font-normal mb-6">
                Discover courses created by educators and institutions, and
                learn at your own pace — from coding and languages to arts
                and practical skills.
              </p>

              {/* Hierarchy */}
              <ul className="space-y-2.5 mb-8 text-sm text-light-on-surface-secondary">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-success shrink-0" />
                  <span>Browse courses by interest area</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-success shrink-0" />
                  <span>Learn through modules and lessons</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-success shrink-0" />
                  <span>Learn at your own pace, anywhere</span>
                </li>
              </ul>

              <button
                type="button"
                onClick={() => handleChoosePath("skills")}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-light-border-strong bg-white text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle transition-all active:scale-[0.98] cursor-pointer"
              >
                <span>Explore Skills &amp; Interests</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
