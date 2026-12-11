import React from "react";
import Image from "next/image";
import { BookOpen, ShieldCheck, Users } from "lucide-react";

/**
 * Community banner. The previous version showed platform metrics
 * (100K+ learners, 10K+ educators, 2K+ institutions, 4.8/5 rating) that
 * came from no real API — they were hardcoded claims. They are removed
 * here: no number is shown unless it comes from a real API call. The
 * banner now states what the platform offers, in words only.
 */
export const StatsSection = () => {
  return (
    <section className="py-12 md:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Banner Card */}
        <div className="relative rounded-2xl border border-light-border bg-white overflow-hidden shadow-card">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            {/* Left Image: Student with Headphones */}
            <div className="lg:col-span-4 relative h-64 lg:h-full min-h-[260px] w-full">
              <Image
                src="/images/stats-student.png"
                alt="Happy student learning with AdadiNEXT"
                fill
                className="object-cover object-left"
                sizes="(max-width: 1024px) 100vw, 360px"
              />
            </div>

            {/* Right Content */}
            <div className="lg:col-span-8 p-8 sm:p-10 lg:pl-10 space-y-6">
              <div className="space-y-2">
                <span className="text-xs font-bold tracking-wider uppercase text-primary">
                  For Learners, Parents and Educators
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-light-on-surface tracking-tight">
                  Real People. Real Progress.
                </h2>
                <p className="text-sm sm:text-base text-light-on-surface-secondary font-normal max-w-xl">
                  Join a growing community that believes in the power of
                  education to create brighter futures.
                </p>
              </div>

              {/* Qualitative highlights — no metrics, no invented counts */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-light-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-tint text-on-primary-tint flex items-center justify-center flex-shrink-0">
                    <BookOpen className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-light-on-surface leading-tight">
                      Structured programmes
                    </div>
                    <div className="text-xs text-light-on-surface-muted font-medium">
                      Academic Learning, grade by grade
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-tint text-on-primary-tint flex items-center justify-center flex-shrink-0">
                    <Users className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-light-on-surface leading-tight">
                      Educator-created courses
                    </div>
                    <div className="text-xs text-light-on-surface-muted font-medium">
                      Skills &amp; Interests, at your pace
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary-tint text-on-primary-tint flex items-center justify-center flex-shrink-0">
                    <ShieldCheck className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-light-on-surface leading-tight">
                      Progress you can see
                    </div>
                    <div className="text-xs text-light-on-surface-muted font-medium">
                      For learners, parents, and educators
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
