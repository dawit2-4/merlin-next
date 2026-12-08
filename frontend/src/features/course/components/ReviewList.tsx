"use client";

import React, { useState } from "react";
import { Star, MessageSquare } from "lucide-react";
import { cn } from "@/utils/cn";
import type { CourseReview } from "@/types/course";

interface ReviewItemProps {
  review: CourseReview & { user_name?: string };
}

export const ReviewItem: React.FC<ReviewItemProps> = ({ review }) => {
  const stars = Array.from({ length: 5 }, (_, i) => i < review.rating);

  return (
    <div className="flex gap-3 py-4 border-b border-slate-50 last:border-0">
      <div className="flex-shrink-0 w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-bold">
        {review.user_name?.charAt(0) || "U"}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-1">
          <div className="flex items-center gap-0.5">
            {stars.map((_, i) => (
              <Star
                key={i}
                className={`w-3 h-3 ${
                  i < review.rating ? "text-amber-400 fill-amber-400" : "text-slate-200"
                }`}
              />
            ))}
            <span className="text-xs font-bold text-slate-700 ml-1">
              {review.rating}
            </span>
          </div>
          <span className="text-xs text-slate-400">{review.user_name || "Anonymous"}</span>
        </div>
        {review.title && (
          <h4 className="text-sm font-bold text-slate-900 mb-1">{review.title}</h4>
        )}
        {review.comment && (
          <p className="text-sm text-slate-600 leading-relaxed">{review.comment}</p>
        )}
      </div>
    </div>
  );
};

interface ReviewListProps {
  reviews: (CourseReview & { user_name?: string })[];
  className?: string;
}

export const ReviewList: React.FC<ReviewListProps> = ({
  reviews,
  className = "",
}) => {
  if (reviews.length === 0) {
    return (
      <div
        className={cn(
          "text-center py-12 border-slate-100 border rounded-2xl bg-slate-50",
          className
        )}
      >
        <MessageSquare className="w-8 h-8 mx-auto mb-3 text-slate-300" />
        <p className="text-sm text-slate-500">No reviews yet</p>
      </div>
    );
  }

  const avgRating =
    reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

  return (
    <div className={cn("space-y-0", className)}>
      {/* Summary */}
      <div className="px-6 py-4 border-b border-slate-100 bg-slate-50">
        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-3xl font-bold text-slate-900 font-heading">
            {avgRating.toFixed(1)}
          </span>
          <span className="text-xs text-slate-500">/ 5</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>{reviews.length}</span>
          <span className="text-slate-400">reviews</span>
        </div>

        {/* Rating breakdown */}
        <div className="mt-4 space-y-1">
          {[5, 4, 3, 2, 1].forEach === undefined ? null : null}
          {[5, 4, 3, 2, 1].map((star) => {
            const count = reviews.filter((r) => r.rating === star).length;
            const pct = reviews.length ? (count / reviews.length) * 100 : 0;
            return (
              <div key={star} className="flex items-center gap-2">
                <span className="w-4 text-right text-xs text-slate-500">
                  {star}
                </span>
                <div className="flex-1 h-1 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-4 text-right text-xs text-slate-500">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Individual reviews */}
      <div className="divide-y divide-slate-50">
        {reviews.map((review) => (
          <ReviewItem key={review.id} review={review} />
        ))}
      </div>
    </div>
  );
};

interface ReviewFormProps {
  courseId: string;
  onSubmit: (data: { rating: number; title?: string; comment?: string }) => void;
  loading?: boolean;
  existingRating?: number;
  className?: string;
}

export const ReviewForm: React.FC<ReviewFormProps> = ({
  courseId,
  onSubmit,
  loading = false,
  existingRating,
  className = "",
}) => {
  void courseId;
  const [rating, setRating] = useState(existingRating ?? 0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) return;
    onSubmit({ rating, title: title.trim() || undefined, comment: comment.trim() || undefined });
  };

  return (
    <div
      className={cn(
        "bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8",
        className
      )}
    >
      <h2 className="text-lg font-bold text-slate-900 mb-6">Leave a Review</h2>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-2">
            Your Rating
          </label>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                  rating >= star
                    ? "text-amber-400 bg-amber-100"
                    : "text-slate-300 hover:text-amber-400 hover:bg-amber-50"
                }`}
              >
                <Star className="w-4 h-4 fill-current" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Review Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What did you like about this course?"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
            disabled={loading}
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
            Your Comment
          </label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            placeholder="Share your experience with other learners..."
            className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000] outline-none transition-all disabled:bg-slate-50"
            disabled={loading}
          />
        </div>

        <button
          type="submit"
          disabled={loading || rating < 1}
          className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-on-primary text-sm font-bold shadow-md shadow-orange-500/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Submitting..." : "Submit Review"}
        </button>
      </form>
    </div>
  );
};
