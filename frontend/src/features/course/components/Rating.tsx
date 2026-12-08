"use client";

import React from "react";
import { cn } from "@/utils/cn";
import { Star } from "lucide-react";

interface RatingProps {
  value: number; // 0-5
  max?: number;
  size?: "xs" | "sm" | "md" | "lg";
  showValue?: boolean;
  showCount?: boolean | { count: number };
  count?: number;
  interactive?: boolean;
  onChange?: (value: number) => void;
  className?: string;
  color?: "amber" | "orange" | "yellow";
}

const sizeClasses = {
  xs: "w-3 h-3",
  sm: "w-4 h-4",
  md: "w-5 h-5",
  lg: "w-6 h-6",
};

const colorClasses = {
  amber: "text-amber-400 fill-amber-400",
  orange: "text-orange-400 fill-orange-400",
  yellow: "text-yellow-400 fill-yellow-400",
};

const emptyColorClasses = {
  amber: "text-amber-200 dark:text-amber-800",
  orange: "text-orange-200 dark:text-orange-800",
  yellow: "text-yellow-200 dark:text-yellow-800",
};

export const Rating: React.FC<RatingProps> = ({
  value,
  max = 5,
  size = "md",
  showValue = false,
  showCount = false,
  count,
  interactive = false,
  onChange,
  className = "",
  color = "amber",
}) => {
  const clampedValue = Math.min(max, Math.max(0, value));
  const fullStars = Math.floor(clampedValue);
  const hasHalfStar = clampedValue % 1 >= 0.5;
  const emptyStars = max - fullStars - (hasHalfStar ? 1 : 0);

  const handleStarClick = (starValue: number) => {
    if (interactive && onChange) {
      onChange(starValue);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent, starValue: number) => {
    if (interactive && onChange) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onChange(starValue);
      } else if (event.key === "ArrowRight" && starValue < max) {
        event.preventDefault();
        onChange(starValue + 1);
      } else if (event.key === "ArrowLeft" && starValue > 1) {
        event.preventDefault();
        onChange(starValue - 1);
      }
    }
  };

  return (
    <div className={cn("inline-flex items-center gap-1", className)}>
      <div className="flex items-center gap-0.5" role={interactive ? "radiogroup" : "img"} aria-label={`${clampedValue} out of ${max} stars`}>
        {/* Full stars */}
        {[...Array(fullStars)].map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => handleStarClick(index + 1)}
            onKeyDown={(e) => handleKeyDown(e, index + 1)}
            disabled={!interactive}
            className={cn(
              "p-0.5 transition-transform hover:scale-110",
              interactive && "cursor-pointer",
              !interactive && "cursor-default",
              colorClasses[color],
              sizeClasses[size]
            )}
            aria-label={`${index + 1} star${index + 1 !== 1 ? "s" : ""}`}
            role={interactive ? "radio" : undefined}
            aria-checked={interactive && clampedValue >= index + 1}
          >
            <Star className="fill-current" />
          </button>
        ))}
        {/* Half star */}
        {hasHalfStar && (
          <button
            type="button"
            onClick={() => handleStarClick(fullStars + 1)}
            onKeyDown={(e) => handleKeyDown(e, fullStars + 1)}
            disabled={!interactive}
            className={cn(
              "p-0.5 transition-transform hover:scale-110 relative",
              interactive && "cursor-pointer",
              !interactive && "cursor-default",
              sizeClasses[size]
            )}
            aria-label={`${fullStars + 1} star${fullStars + 1 !== 1 ? "s" : ""}`}
            role={interactive ? "radio" : undefined}
            aria-checked={interactive && clampedValue >= fullStars + 0.5}
          >
            <Star className={cn("absolute inset-0", emptyColorClasses[color])} />
            <div className="absolute inset-0 overflow-hidden" style={{ width: "50%" }}>
              <Star className={cn("fill-current", colorClasses[color])} />
            </div>
          </button>
        )}
        {/* Empty stars */}
        {[...Array(emptyStars)].map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => handleStarClick(fullStars + (hasHalfStar ? 1 : 0) + index + 1)}
            onKeyDown={(e) => handleKeyDown(e, fullStars + (hasHalfStar ? 1 : 0) + index + 1)}
            disabled={!interactive}
            className={cn(
              "p-0.5 transition-transform hover:scale-110",
              interactive && "cursor-pointer",
              !interactive && "cursor-default",
              emptyColorClasses[color],
              sizeClasses[size]
            )}
            aria-label={`${fullStars + (hasHalfStar ? 1 : 0) + index + 1} star${fullStars + (hasHalfStar ? 1 : 0) + index + 1 !== 1 ? "s" : ""}`}
            role={interactive ? "radio" : undefined}
            aria-checked={false}
          >
            <Star />
          </button>
        ))}
      </div>

      {showValue && (
        <span className="text-sm font-bold text-slate-900 dark:text-white ml-1">
          {clampedValue.toFixed(1)}
        </span>
      )}

      {showCount && count !== undefined && (
        <span className="text-sm text-slate-500 dark:text-slate-400 ml-1">
          ({count})
        </span>
      )}

      {showCount && typeof showCount === "object" && showCount.count !== undefined && (
        <span className="text-sm text-slate-500 dark:text-slate-400 ml-1">
          ({showCount.count})
        </span>
      )}
    </div>
  );
};

export const RatingBreakdown: React.FC<{
  rating: number; // 0-5
  breakdown: number[]; // [5-star count, 4-star count, 3-star count, 2-star count, 1-star count]
  totalReviews: number;
  className?: string;
  color?: "amber" | "orange" | "yellow";
}> = ({ rating, breakdown, totalReviews, className = "", color = "amber" }) => {
  const maxCount = Math.max(...breakdown, 1);

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-start gap-6">
        {/* Overall Rating */}
        <div className="flex flex-col items-center py-4 px-6 rounded-[12px] bg-slate-50 dark:bg-slate-800/50 min-w-[120px]">
          <span className="text-4xl font-bold text-slate-900 dark:text-white">{rating.toFixed(1)}</span>
          <Rating value={rating} size="md" color={color} className="my-2" />
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {totalReviews} review{totalReviews !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Breakdown Bars */}
        <div className="flex-1 space-y-2">
          {breakdown.map((count, index) => {
            const stars = 5 - index;
            const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
            return (
              <div key={stars} className="flex items-center gap-3">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400 w-10 text-right">
                  {stars}★
                </span>
                <div className="flex-1 h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${percentage}%` }}
                  >
                    <div className={cn("h-full rounded-full", colorClasses[color].replace("text-", "bg-").replace("fill-", "bg-"))} />
                  </div>
                </div>
                <span className="text-sm text-slate-500 dark:text-slate-400 w-12 text-right">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const RatingSummary: React.FC<{
  rating: number;
  totalReviews: number;
  breakdown?: number[];
  className?: string;
  color?: "amber" | "orange" | "yellow";
}> = ({ rating, totalReviews, breakdown, className = "", color = "amber" }) => {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Rating value={rating} size="lg" color={color} showValue showCount={{ count: totalReviews }} />
      {breakdown && totalReviews > 0 && (
        <button
          type="button"
          className="text-sm text-slate-500 dark:text-slate-400 hover:text-primary-hover dark:hover:text-orange-400 font-medium transition-colors"
        >
          View all {totalReviews} reviews
        </button>
      )}
    </div>
  );
};