"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { Award, Sparkles, CheckCircle, Download, X, Share2 } from "lucide-react";
import type { CourseCertificate } from "@/types/course";

interface CourseCompletionCelebrationProps {
  courseTitle: string;
  certificate: CourseCertificate;
  onClose: () => void;
}

export function CourseCompletionCelebration({
  courseTitle,
  certificate,
  onClose,
}: CourseCompletionCelebrationProps) {
  useEffect(() => {
    // Prevent body scroll when modal is open
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  useEffect(() => {
    // Trigger confetti animation
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Background overlay */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-300"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl animate-in zoom-in-95 fade-in duration-300 overflow-hidden">
        {/* Confetti/celebration header */}
        <div className="relative bg-gradient-to-br from-[#FF6000] via-[#E85500] to-orange-600 p-8 text-center">
          <div className="absolute inset-0 overflow-hidden">
            {/* Decorative circles */}
            <div className="absolute top-4 left-4 w-12 h-12 rounded-full bg-white/20" />
            <div className="absolute top-8 right-6 w-8 h-8 rounded-full bg-white/15" />
            <div className="absolute bottom-4 left-8 w-16 h-16 rounded-full bg-white/10" />
            <div className="absolute bottom-8 right-4 w-10 h-10 rounded-full bg-white/20" />
          </div>

          <div className="relative z-10 space-y-4">
            <div className="flex justify-center">
              <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center">
                <Award className="w-10 h-10 text-on-primary" />
              </div>
            </div>
            <div>
              <h2 className="text-3xl font-bold text-on-primary mb-1">Congratulations! &nbsp;&#127881;</h2>
              <p className="text-on-primary/90 text-lg">You&apos;ve completed the course</p>
            </div>
            <h3 className="text-xl font-semibold text-on-primary/95 max-w-md mx-auto">
              {courseTitle}
            </h3>
          </div>
        </div>

        {/* Certificate details */}
        <div className="p-8 space-y-6">
          <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl bg-white flex items-center justify-center text-primary-hover flex-shrink-0">
                <CheckCircle className="w-7 h-7" />
              </div>
              <div className="flex-1">
                <h4 className="text-lg font-bold text-slate-900 mb-1">Certificate Earned</h4>
                <p className="text-slate-600 text-sm">
                  Certificate ID: <span className="font-mono text-slate-900">{certificate.id.slice(0, 8)}...</span>
                </p>
                {certificate.issued_at && (
                  <p className="text-slate-500 text-sm mt-1">
                    Issued on {new Date(certificate.issued_at).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => {
                window.open(certificate.certificate_url, "_blank");
              }}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-primary text-on-primary rounded-xl font-semibold hover:bg-primary-hover transition-colors"
            >
              <Download className="w-5 h-5" />
              Download Certificate
            </button>
            <button
              onClick={() => {
                // Share functionality - could use Web Share API
                if (navigator.share) {
                  navigator.share({
                    title: `Certificate: ${courseTitle}`,
                    text: `I just completed ${courseTitle} on AdadiNEXT!`,
                    url: window.location.href,
                  });
                } else {
                  navigator.clipboard.writeText(window.location.href);
                }
              }}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-white text-slate-700 border border-slate-200 rounded-xl font-semibold hover:bg-slate-50 hover:border-slate-300 transition-colors"
            >
              <Share2 className="w-5 h-5" />
              Share
            </button>
            <button
              onClick={onClose}
              className="sm:w-auto px-6 py-3 text-slate-600 font-semibold hover:text-slate-900 transition-colors"
            >
              Continue Exploring
            </button>
          </div>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
          aria-label="Close celebration"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Sparkles animation */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Sparkles
            key={i}
            className="absolute text-yellow-300 animate-bounce"
            style={{
              top: `${20 + i * 10}%`,
              left: `${10 + (i * 15) % 80}%`,
              animationDelay: `${i * 100}ms`,
              fontSize: `${16 + (i % 3) * 8}px`,
            }}
          />
        ))}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}