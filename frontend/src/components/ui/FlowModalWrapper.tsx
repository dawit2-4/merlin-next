"use client";

import React from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { WelcomeScreen } from "@/features/onboarding/components/WelcomeScreen";

interface FlowModalWrapperProps {
  children: React.ReactNode;
  closeHref?: string;
  onClose?: () => void;
  className?: string;
}

export const FlowModalWrapper: React.FC<FlowModalWrapperProps> = ({
  children,
  closeHref = "/",
  onClose,
  className = "",
}) => {
  const handleClose = () => {
    if (onClose) {
      onClose();
    } else if (typeof window !== "undefined") {
      window.location.href = closeHref;
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      {/* 1. Underlying Home Page as the background */}
      <div
        className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
        aria-hidden="true"
      >
        <div className="w-full h-full filter blur-[1.5px] scale-[1.01] opacity-90 overflow-hidden">
          <WelcomeScreen />
        </div>
      </div>

      {/* 2. Frosted & Dimmed Backdrop Overlay */}
      <div
        className="fixed inset-0 z-40 bg-[#070A12]/70 backdrop-blur-sm transition-opacity duration-300"
        aria-hidden="true"
      />

      {/* 3. Centered Popup Container */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        {/* Backdrop click to dismiss */}
        <div
          onClick={handleClose}
          className="fixed inset-0 -z-10 cursor-pointer"
          title="Click to dismiss"
        />

        {/* Modal Card with Close Button */}
        <div className={`relative max-h-[96vh] my-auto animate-in fade-in zoom-in-95 duration-200 ${className}`}>
          {/* Close 'X' Button */}
          <Link
            href={closeHref}
            onClick={(e) => {
              if (onClose) {
                e.preventDefault();
                onClose();
              }
            }}
            className="absolute top-3.5 right-3.5 sm:-top-3.5 sm:-right-3.5 z-50 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900/90 hover:bg-slate-950 text-white flex items-center justify-center shadow-xl border border-slate-700/80 hover:scale-105 active:scale-95 transition-all cursor-pointer group"
            aria-label="Close"
          >
            <X className="w-4 h-4 text-slate-300 group-hover:text-white transition-colors" />
          </Link>

          {children}
        </div>
      </div>
    </div>
  );
};
