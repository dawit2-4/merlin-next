"use client";

import React from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { ROUTES } from "@/constants/routes";

/**
 * Honest unavailable-state shell for Academic Learning.
 *
 * There is no academic backend yet — no programmes, segments, grades,
 * subjects, topics, or resources exist in the API — so these pages
 * render a navigation shell + empty state and nothing else. No fake
 * programmes, subjects, or progress, and no buttons that imply an
 * action (audit risk R9). The only links are to real routes: back to
 * the student Overview, and to the Skills & Interests marketplace
 * (/courses), which is available today.
 *
 * Programme names and coverage below are the verified facts from the
 * AdadiNEXT brief: Academic Learning is organised by educational
 * level, not age.
 */
export const ACADEMIC_PROGRAMMES: { name: string; coverage: string }[] = [
  {
    name: "Adadiko Kids Program",
    coverage: "Early Childhood + Grades 1–4 · Skills Stage I, ages 0–8",
  },
  {
    name: "Adadiko Gamme Program",
    coverage: "Grades 5–8 + Grades 9–10 · Skills Stage II, ages 9–16",
  },
  {
    name: "Adadiko Gamme G Program",
    coverage:
      "Grades 11–12 + Higher / Professional / Continuing Education · Skills Stage III, ages 17–24 + Stage IV, ages 25+",
  },
];

interface AcademicUnavailableProps {
  title: string;
  description: string;
}

export const AcademicUnavailable: React.FC<AcademicUnavailableProps> = ({
  title,
  description,
}) => {
  return (
    <div className="space-y-6 sm:space-y-7">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          {title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Academic Learning
        </p>
      </div>

      <div className="rounded-[12px] bg-white border border-[#E2E8F0] p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#FFF7ED] text-[#C2410C] ring-1 ring-[#E2E8F0]">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#1E293B]">
              Academic Learning is not available yet
            </h2>
            <p className="mt-1 text-sm text-[#64748B] leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-6 border-t border-[#E2E8F0] pt-5">
          <h3 className="text-sm font-bold text-[#1E293B]">
            What will appear here
          </h3>
          <p className="mt-1 text-sm text-[#64748B] leading-relaxed">
            Academic Learning is organised by educational level, not age.
            Once academic content is published, your programme, segment,
            grade, subjects, topics, and progress will appear here.
          </p>
          <ul className="mt-4 space-y-3">
            {ACADEMIC_PROGRAMMES.map((programme) => (
              <li
                key={programme.name}
                className="rounded-[12px] bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3"
              >
                <p className="text-sm font-bold text-[#1E293B]">
                  {programme.name}
                </p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {programme.coverage}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[#E2E8F0] pt-5">
          <Link
            href={ROUTES.COURSES}
            className="text-sm font-bold text-[#C2410C] hover:text-[#C2410C] underline underline-offset-2"
          >
            Explore courses in the Skills &amp; Interests marketplace
          </Link>
          <Link
            href={ROUTES.DASHBOARD_STUDENT}
            className="text-sm font-bold text-[#475569] hover:text-[#1E293B]"
          >
            &larr; Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
};
