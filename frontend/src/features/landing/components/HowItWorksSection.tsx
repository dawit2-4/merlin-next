import React from "react";
import { User, Shield, UserCheck, Monitor, ChevronRight } from "lucide-react";

const steps = [
  {
    step: "1",
    title: "Create Your Account",
    description: "Sign up with your email and password.",
    icon: User,
  },
  {
    step: "2",
    title: "Verify Your Identity",
    description: "Confirm your email and secure your account.",
    icon: Shield,
  },
  {
    step: "3",
    title: "Choose Your Profile",
    description: "Select Student, Parent, Educator or Institution.",
    icon: UserCheck,
  },
  {
    step: "4",
    title: "Start Learning",
    description: "Access your personalized dashboard and explore.",
    icon: Monitor,
  },
];

export const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-16 md:py-24 bg-white border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            How It Works
          </h2>
          <p className="text-base sm:text-lg text-slate-600 font-normal">
            Getting started is simple. Follow these 4 easy steps.
          </p>
        </div>

        {/* 4 Steps Row with Connector Arrows */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <div key={index} className="flex flex-col items-center text-center relative group">
                
                {/* Step Circle with Floating Number Badge */}
                <div className="relative mb-6">
                  {/* Floating Number Badge on top left of circle */}
                  <span className="absolute -top-1 -left-2 z-10 w-6 h-6 rounded-full bg-brand-orange text-white text-xs font-bold flex items-center justify-center shadow-sm">
                    {item.step}
                  </span>

                  {/* Main Icon Circle */}
                  <div className="w-16 h-16 rounded-full bg-slate-50 border border-slate-200 text-slate-700 flex items-center justify-center shadow-sm transition-transform group-hover:scale-105 group-hover:border-brand-orange/40 group-hover:text-brand-orange">
                    <Icon className="w-7 h-7 stroke-[2]" />
                  </div>
                </div>

                {/* Step Title */}
                <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-2">
                  {item.title}
                </h3>

                {/* Step Description */}
                <p className="text-xs sm:text-sm text-slate-500 max-w-[220px] leading-relaxed">
                  {item.description}
                </p>

                {/* Arrow to Next Step (Hidden on last item and mobile) */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:flex absolute top-8 -right-4 translate-x-1/2 text-slate-300">
                    <ChevronRight className="w-6 h-6 stroke-[1.8]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
