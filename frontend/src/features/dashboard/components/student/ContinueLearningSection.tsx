"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Play, User } from "lucide-react";
import { EnrolledCourse } from "../../types/student";
import { EmptyState } from "@/features/course/components";

interface ContinueLearningSectionProps {
  courses?: EnrolledCourse[];
  onCourseClick?: (course: EnrolledCourse) => void;
}

/**
 * The dashboard currently passes the course level in the `category`
 * field (StudentDashboardScreen maps `category: course.level`), and the
 * Course record carries only a category_id — no category name is
 * available to this component. So a level value is shown honestly as
 * a level, a real category name is shown as a category, and the pill
 * is omitted when there is nothing real to show. The real fix — passing
 * the category name from a categories lookup — belongs to the dashboard
 * screen that builds these props.
 */
const COURSE_LEVELS = ["beginner", "intermediate", "advanced"] as const;

function pillLabel(value?: string): string | null {
  if (!value) return null;
  if ((COURSE_LEVELS as readonly string[]).includes(value.toLowerCase())) {
    return `Level: ${value.charAt(0).toUpperCase() + value.slice(1)}`;
  }
  return value;
}

export const ContinueLearningSection: React.FC<ContinueLearningSectionProps> = ({
  courses,
  onCourseClick,
}) => {
  // Only real enrolled courses passed in via props are rendered
  // (StudentDashboardScreen maps courseService.listEnrollments() +
  // listCourses() to EnrolledCourse[]). An empty list is an honest
  // empty state, not placeholder courses.
  const items = courses ?? [];

  if (items.length === 0) {
    return (
      <section className="space-y-4">
        {/* Section Header */}
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#1E293B] leading-tight">
              Continue Learning
            </h2>
            <p className="text-xs sm:text-[13px] text-[#64748B] font-normal mt-0.5">
              Pick up where you left off
            </p>
          </div>

          <Link
            href="/student/enrollments"
            className="text-xs sm:text-sm font-bold text-[#C2410C] hover:text-[#C2410C] flex items-center gap-0.5 transition-colors group"
          >
            <span>View all</span>
            <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div className="rounded-[12px] bg-white border border-[#E2E8F0]">
          <EmptyState
            title="No courses in progress yet"
            description="Enroll in a course to start learning — your courses will appear here."
          />
        </div>
      </section>
    );
  }

  // Render responsive SVG illustrations mimicking the screenshot's course thumbnails
  const renderThumbnailVisual = (type: string) => {
    switch (type) {
      case "react":
        return (
          <div className="absolute inset-0 bg-[#0B1120] flex items-center justify-between p-4 overflow-hidden">
            {/* Code lines */}
            <div className="space-y-1.5 opacity-70 w-3/5 font-mono text-[9px] text-cyan-400">
              <div className="flex gap-1.5">
                <span className="text-purple-400">const</span>
                <span className="text-yellow-300">useCustomHook</span>
                <span>= () =&gt; &#123;</span>
              </div>
              <div className="pl-3 text-slate-400">
                <span>const [state, set] = useState();</span>
              </div>
              <div className="pl-3 text-emerald-400">
                <span>useEffect(() =&gt; &#123; fetch() &#125;);</span>
              </div>
              <div className="text-purple-400">&#125;;</div>
            </div>

            {/* Glowing React Logo Atom */}
            <div className="relative w-20 h-20 -mr-2 text-cyan-400/90 flex-shrink-0 animate-pulse duration-1000">
              <svg viewBox="0 0 100 100" fill="none" className="w-full h-full">
                <ellipse
                  cx="50"
                  cy="50"
                  rx="42"
                  ry="16"
                  stroke="currentColor"
                  strokeWidth="2.5"
                />
                <ellipse
                  cx="50"
                  cy="50"
                  rx="42"
                  ry="16"
                  transform="rotate(60 50 50)"
                  stroke="currentColor"
                  strokeWidth="2.5"
                />
                <ellipse
                  cx="50"
                  cy="50"
                  rx="42"
                  ry="16"
                  transform="rotate(120 50 50)"
                  stroke="currentColor"
                  strokeWidth="2.5"
                />
                <circle cx="50" cy="50" r="6" fill="currentColor" />
              </svg>
            </div>
          </div>
        );

      case "design":
        return (
          <div className="absolute inset-0 bg-[#EFECE6] flex items-center justify-center p-3 overflow-hidden">
            {/* Wireframe sketch visual on paper texture */}
            <svg viewBox="0 0 280 140" fill="none" className="w-full h-full text-slate-800">
              {/* Paper grid background */}
              <defs>
                <pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse">
                  <path d="M 12 0 L 0 0 0 12" fill="none" stroke="#E2DDD5" strokeWidth="0.8" />
                </pattern>
              </defs>
              <rect width="280" height="140" fill="url(#grid)" />

              {/* Mobile device wireframe mockup */}
              <rect
                x="30"
                y="15"
                width="64"
                height="110"
                rx="8"
                fill="#FFFFFF"
                stroke="#475569"
                strokeWidth="2"
              />
              <rect x="40" y="24" width="44" height="24" rx="4" fill="#E2E8F0" />
              <line x1="40" y1="56" x2="74" y2="56" stroke="#64748B" strokeWidth="2.5" />
              <line x1="40" y1="64" x2="84" y2="64" stroke="#94A3B8" strokeWidth="2" />
              <rect x="40" y="74" width="20" height="20" rx="3" fill="#E2E8F0" />
              <rect x="64" y="74" width="20" height="20" rx="3" fill="#E2E8F0" />

              {/* Desktop / tablet card wireframe */}
              <rect
                x="110"
                y="20"
                width="140"
                height="95"
                rx="6"
                fill="#FFFFFF"
                stroke="#334155"
                strokeWidth="1.8"
              />
              <rect x="120" y="32" width="60" height="10" rx="2" fill="#CBD5E1" />
              <rect x="120" y="48" width="120" height="48" rx="4" fill="#F1F5F9" />
              <circle cx="140" cy="72" r="10" fill="#E2E8F0" />

              {/* Designer stylus pen sketching line */}
              <path
                d="M160 100 L205 60 L215 70 L170 110 Z"
                fill="#D97706"
                stroke="#78350F"
                strokeWidth="1.5"
              />
              <path d="M155 105 L160 100 L170 110 Z" fill="#451A03" />
            </svg>
          </div>
        );

      case "data":
      default:
        return (
          <div className="absolute inset-0 bg-[#030704] flex items-center justify-between p-4 overflow-hidden">
            {/* Matrix green code columns */}
            <div className="font-mono text-[9px] text-emerald-500/80 leading-relaxed space-y-0.5 opacity-90 select-none">
              <div>import pandas as pd</div>
              <div>import numpy as np</div>
              <div>df = pd.read_csv(&apos;data.csv&apos;)</div>
              <div>df[&apos;score&apos;].apply(lambda x: x*1.5)</div>
              <div>model.fit(X_train, y_train)</div>
            </div>

            {/* Neural/Data wave graph */}
            <div className="w-24 h-20 text-emerald-400 relative flex items-center">
              <svg viewBox="0 0 100 60" fill="none" className="w-full h-full">
                <path
                  d="M0 45 C 20 50, 30 10, 50 30 C 70 50, 80 5, 100 20"
                  stroke="#10B981"
                  strokeWidth="3"
                  fill="none"
                />
                <path
                  d="M0 45 C 20 50, 30 10, 50 30 C 70 50, 80 5, 100 20 L100 60 L0 60 Z"
                  fill="url(#emeraldGrad)"
                  opacity="0.25"
                />
                <circle cx="50" cy="30" r="3.5" fill="#34D399" />
                <circle cx="100" cy="20" r="3.5" fill="#34D399" />
                <defs>
                  <linearGradient id="emeraldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="transparent" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>
        );
    }
  };

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#1E293B] leading-tight">
            Continue Learning
          </h2>
          <p className="text-xs sm:text-[13px] text-[#64748B] font-normal mt-0.5">
            Pick up where you left off
          </p>
        </div>

        <Link
          href="/student/enrollments"
          className="text-xs sm:text-sm font-bold text-[#C2410C] hover:text-[#C2410C] flex items-center gap-0.5 transition-colors group"
        >
          <span>View all</span>
          <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>

      {/* 3 Course Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {items.map((course) => (
          <div
            key={course.id}
            onClick={() => onCourseClick && onCourseClick(course)}
            className="group rounded-[12px] bg-white border border-[#E2E8F0] shadow-sm hover:-translate-y-0.5 hover:border-[#FFB366] hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between cursor-pointer"
          >
            {/* Top Thumbnail Container */}
            <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-slate-900">
              {renderThumbnailVisual(course.thumbnailType)}

              {/* Level / category pill — see pillLabel above: the level
                  is never presented as a category. */}
              {(() => {
                const label = pillLabel(course.category);
                return label ? (
                  <div className="absolute top-3 left-3 z-10">
                    <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-black/60 backdrop-blur-md text-white border border-white/10 shadow-sm">
                      {label}
                    </span>
                  </div>
                ) : null;
              })()}

              {/* Bottom Progress Overlay matching Screenshot */}
              <div className="absolute inset-x-0 bottom-0 z-10 p-3 pt-6 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                <div className="flex items-center justify-between text-white text-[11px] font-semibold mb-1.5">
                  <span className="drop-shadow-xs">{course.progressPercent}% complete</span>
                </div>
                {/* Progress Bar Container */}
                <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden backdrop-blur-xs">
                  <div
                    className="h-full bg-[#059669] rounded-full transition-all duration-500 shadow-sm"
                    style={{ width: `${course.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Body Content */}
            <div className="p-4 sm:p-5 flex flex-col justify-between flex-1">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#1E293B] group-hover:text-[#C2410C] transition-colors leading-snug line-clamp-1">
                  {course.title}
                </h3>

                <div className="flex items-center gap-2 mt-2 text-xs text-[#64748B] font-medium">
                  <div className="w-5 h-5 rounded-full bg-[#F8FAFC] flex items-center justify-center text-[#64748B] ring-1 ring-[#E2E8F0]">
                    <User className="w-3 h-3" />
                  </div>
                  <span>{course.instructor}</span>
                </div>
              </div>

              {/* Bottom Full-width Continue Action */}
              <button
                type="button"
                className="mt-4 w-full py-2.5 rounded-[12px] border border-[#E2E8F0] hover:border-[#FF7A00] hover:bg-[#FFF7ED] text-[#475569] hover:text-[#C2410C] text-xs font-bold transition-all duration-150 flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                <div className="w-4 h-4 rounded-full border border-current flex items-center justify-center">
                  <Play className="w-2 h-2 fill-current ml-0.5" />
                </div>
                <span>Continue</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
