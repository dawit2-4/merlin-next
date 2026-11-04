import React from "react";
import { BookOpen, BarChart3, ShieldCheck, Users, Settings, Laptop } from "lucide-react";

const features = [
  {
    title: "Rich Learning Content",
    description: "Engaging materials, videos, quizzes and more.",
    icon: BookOpen,
    bg: "bg-blue-50",
    text: "text-blue-600",
  },
  {
    title: "Track Progress",
    description: "Monitor growth with real-time insights.",
    icon: BarChart3,
    bg: "bg-orange-50",
    text: "text-brand-orange",
  },
  {
    title: "Safe & Secure",
    description: "Your data and privacy come first.",
    icon: ShieldCheck,
    bg: "bg-emerald-50",
    text: "text-emerald-600",
  },
  {
    title: "Parent Involvement",
    description: "Stay connected with your child's progress.",
    icon: Users,
    bg: "bg-amber-50",
    text: "text-amber-600",
  },
  {
    title: "Expert Educators",
    description: "Learn from qualified and experienced educators.",
    icon: Settings,
    bg: "bg-sky-50",
    text: "text-sky-600",
  },
  {
    title: "Flexible Access",
    description: "Learn anytime, anywhere, on any device.",
    icon: Laptop,
    bg: "bg-indigo-50",
    text: "text-indigo-600",
  },
];

export const FeaturesSection = () => {
  return (
    <section id="features" className="py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Everything You Need for Successful Learning
          </h2>
          <p className="text-base sm:text-lg text-slate-600 font-normal">
            A complete ecosystem designed to support every learner&apos;s journey.
          </p>
        </div>

        {/* 6-Grid Feature Pillars */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6 sm:gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="flex flex-col items-center text-center p-4 rounded-2xl hover:bg-slate-50/70 transition-all group"
              >
                {/* Icon Circle */}
                <div
                  className={`w-14 h-14 rounded-full ${feature.bg} ${feature.text} flex items-center justify-center mb-4 transition-transform group-hover:scale-110 shadow-sm`}
                >
                  <Icon className="w-6 h-6 stroke-[2.2]" />
                </div>

                {/* Title */}
                <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-2 leading-snug">
                  {feature.title}
                </h3>

                {/* Subtitle */}
                <p className="text-xs text-slate-500 leading-relaxed font-normal">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
