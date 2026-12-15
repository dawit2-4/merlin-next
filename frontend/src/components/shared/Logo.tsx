import React from "react";
import Link from "next/link";
import Image from "next/image";

export interface LogoProps {
  inverted?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  href?: string | null;
  showText?: boolean;
  withTagline?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  inverted = false,
  className = "",
  size = "md",
  href = "/",
  showText = true,
  withTagline = false,
}) => {
  const config = {
    sm: {
      imgSize: "w-9 h-9 sm:w-10 sm:h-10",
      pxSize: 40,
      textSize: "text-lg sm:text-xl",
      taglineSize: "text-[9px]",
      gap: "gap-2 sm:gap-2.5",
    },
    md: {
      imgSize: "w-11 h-11 sm:w-12 sm:h-12",
      pxSize: 48,
      textSize: "text-xl sm:text-2xl",
      taglineSize: "text-[10px]",
      gap: "gap-2.5 sm:gap-3",
    },
    lg: {
      imgSize: "w-12 h-12 sm:w-14 sm:h-14",
      pxSize: 56,
      textSize: "text-2xl sm:text-3xl",
      taglineSize: "text-[11px]",
      gap: "gap-3 sm:gap-3.5",
    },
    xl: {
      imgSize: "w-16 h-16 sm:w-20 sm:h-20",
      pxSize: 80,
      textSize: "text-3xl sm:text-4xl",
      taglineSize: "text-xs",
      gap: "gap-3.5 sm:gap-4",
    },
  }[size];

  const content = (
    <div className={`relative inline-flex items-center shrink-0 ${config.gap}`}>
      {/* 1. Rounded Logo Mark (clearly visible & identified) */}
      <div
        className={`relative ${config.imgSize} rounded-full overflow-hidden shadow-sm bg-white shrink-0 group-hover:scale-105 transition-transform duration-200 ${
          inverted
            ? "ring-2 ring-white/20 shadow-md shadow-black/20"
            : "ring-1 ring-slate-900/10 shadow-sm"
        }`}
      >
        <Image
          src="/images/logo-circle.png"
          alt="AdadiNext Logo"
          fill
          sizes={`${config.pxSize}px`}
          priority
          className="object-cover"
        />
      </div>

      {/* 2. Text "AdadiNext" aside with different color combination for Adadi and Next */}
      {showText && (
        <div className="flex flex-col leading-none select-none text-left whitespace-nowrap">
          <div className={`${config.textSize} font-black tracking-tight font-heading flex items-baseline`}>
            <span
              className={`transition-colors ${
                inverted ? "text-white" : "text-slate-900"
              }`}
            >
              Adadi
            </span>
            <span className="text-primary ml-0.5 font-black">
              NEXT
            </span>
          </div>
          {withTagline && (
            <span
              className={`font-semibold tracking-wider uppercase mt-1 transition-colors ${config.taglineSize} ${
                inverted ? "text-slate-400" : "text-slate-500"
              }`}
            >
              Imagine. Build. Become.
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (href === null || href === "") {
    return <div className={`inline-flex items-center justify-center ${className}`}>{content}</div>;
  }

  return (
    <Link href={href} className={`inline-flex items-center justify-center group ${className}`}>
      {content}
    </Link>
  );
};
