import React from "react";
import Image from "next/image";
import { User, Trophy, Building2, Star } from "lucide-react";

export const StatsSection = () => {
  return (
    <section className="py-12 md:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Banner Card */}
        <div className="relative rounded-3xl border border-orange-100 bg-gradient-to-r from-orange-50/70 via-amber-50/30 to-white overflow-hidden shadow-soft">
          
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
                <span className="text-xs font-bold tracking-wider uppercase text-brand-orange">
                  Trusted by Learners, Parents and Educators
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
                  Real People. Real Progress.
                </h2>
                <p className="text-sm sm:text-base text-slate-600 font-normal max-w-xl">
                  Join a growing community that believes in the power of education to create brighter futures.
                </p>
              </div>

              {/* 4 Stats Grid */}
              <div className="pt-2 grid grid-cols-2 sm:grid-cols-4 gap-6 border-t border-orange-100/60">
                
                {/* Stat 1 */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-orange-100/70 text-brand-orange flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">100K+</div>
                    <div className="text-xs text-slate-500 font-medium">Active Learners</div>
                  </div>
                </div>

                {/* Stat 2 */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-orange-100/70 text-brand-orange flex items-center justify-center flex-shrink-0">
                    <Trophy className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">10K+</div>
                    <div className="text-xs text-slate-500 font-medium">Educators</div>
                  </div>
                </div>

                {/* Stat 3 */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-orange-100/70 text-brand-orange flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">2K+</div>
                    <div className="text-xs text-slate-500 font-medium">Institutions</div>
                  </div>
                </div>

                {/* Stat 4 */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-orange-100/70 text-brand-orange flex items-center justify-center flex-shrink-0">
                    <Star className="w-5 h-5 stroke-[2.2] fill-brand-orange" />
                  </div>
                  <div>
                    <div className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">4.8/5</div>
                    <div className="text-xs text-slate-500 font-medium">Average Rating</div>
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
