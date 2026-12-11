"use client";

import React, { useEffect, useState } from "react";
import { X, UserPlus } from "lucide-react";
import { useInstitution } from "@/store/InstitutionContext";

export function QuickEnrollModal() {
  const {
    isEnrollModalOpen,
    setIsEnrollModalOpen,
    learners,
    classes,
    showToast,
  } = useInstitution();

  const [selectedLearners, setSelectedLearners] = useState<string[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && isEnrollModalOpen) {
        setIsEnrollModalOpen(false);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isEnrollModalOpen, setIsEnrollModalOpen]);

  // Reset form when modal opens
  useEffect(() => {
    if (isEnrollModalOpen) {
      setSelectedLearners([]);
      setSelectedClassId("");
      setSearchQuery("");
    }
  }, [isEnrollModalOpen]);

  if (!isEnrollModalOpen) return null;

  const filteredLearners = learners.filter((l) => {
    const q = searchQuery.trim().toLowerCase();
    const matchText =
      !q || l.name.toLowerCase().includes(q) || l.id.toLowerCase().includes(q);
    return matchText;
  });

  const availableClasses = classes.filter((c) => c.status === "Active");

  const handleToggleLearner = (id: string) => {
    setSelectedLearners((prev) =>
      prev.includes(id) ? prev.filter((l) => l !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    if (selectedLearners.length === filteredLearners.length) {
      setSelectedLearners([]);
    } else {
      setSelectedLearners(filteredLearners.map((l) => l.id));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedLearners.length === 0 || !selectedClassId) return;

    const classSection = classes.find((c) => c.id === selectedClassId);
    if (!classSection) return;

    const availableSlots = classSection.capacity - classSection.learnerCount;
    if (selectedLearners.length > availableSlots) {
      showToast(
        `Only ${availableSlots} slots available in this class`,
        "warning",
      );
      return;
    }

    // In a real app, this would call an API to enroll learners
    showToast(
      `${selectedLearners.length} learner(s) enrolled in ${classSection.name}`,
      "success",
    );
    setIsEnrollModalOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="enroll-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-deep/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsEnrollModalOpen(false);
      }}
    >
      <div className="w-full max-w-3xl bg-light-surface rounded-2xl shadow-[0_12px_32px_rgba(15,23,42,0.18)] overflow-hidden border border-light-border max-h-[90vh] flex flex-col">
        <header className="px-6 py-4 bg-chrome text-on-chrome flex items-center justify-between">
          <h2
            id="enroll-modal-title"
            className="text-lg font-semibold text-on-chrome flex items-center gap-2"
          >
            <UserPlus className="w-5 h-5" aria-hidden="true" />
            Quick Enroll Learners
          </h2>
          <button
            type="button"
            onClick={() => setIsEnrollModalOpen(false)}
            aria-label="Close modal"
            className="w-9 h-9 rounded text-chrome-muted hover:text-on-chrome flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 flex flex-col gap-6"
        >
          {/* Step 1: Select Class */}
          <section>
            <h3 className="text-sm font-semibold text-light-on-surface mb-3">
              Step 1: Select Class Section
            </h3>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-light-on-surface">
                Class Section *
              </span>
              <select
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                required
                className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">Choose a class section</option>
                {availableClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.learnerCount}/{cls.capacity})
                  </option>
                ))}
              </select>
            </label>
            {selectedClassId && (
              <p className="mt-2 text-sm text-light-on-surface-secondary">
                {(availableClasses.find((c) => c.id === selectedClassId)
                  ?.capacity ?? 0) -
                  (availableClasses.find((c) => c.id === selectedClassId)
                    ?.learnerCount ?? 0)}{" "}
                slots available{" "}
              </p>
            )}
          </section>

          {/* Step 2: Select Learners */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-light-on-surface">
                Step 2: Select Learners
              </h3>
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-sm text-primary-hover hover:underline"
              >
                {selectedLearners.length === filteredLearners.length &&
                filteredLearners.length > 0
                  ? "Deselect All"
                  : "Select All"}
              </button>
            </div>

            <div className="relative mb-4">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search learners by name or ID..."
                className="w-full h-10 pl-9 pr-3 rounded bg-light-surface-subtle border border-light-border-strong text-sm text-light-on-surface placeholder:text-light-on-surface-muted focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <UserPlus
                className="w-4 h-4 text-light-on-surface-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <div className="bg-light-surface-subtle border border-light-border rounded-lg max-h-80 overflow-y-auto">
              {filteredLearners.length === 0 ? (
                <div className="p-6 text-center text-light-on-surface-muted">
                  No learners found matching your search.
                </div>
              ) : (
                <div className="divide-y divide-light-border">
                  <div className="px-4 py-3 bg-light-surface border-b border-light-border flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={
                        selectedLearners.length === filteredLearners.length &&
                        filteredLearners.length > 0
                      }
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded border-light-border-strong text-primary focus:ring-primary"
                    />
                    <span className="text-sm font-medium text-light-on-surface">
                      Select All ({filteredLearners.length})
                    </span>
                  </div>
                  {filteredLearners.map((learner) => (
                    <div
                      key={learner.id}
                      className="px-4 py-3 flex items-center gap-3 hover:bg-light-surface transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedLearners.includes(learner.id)}
                        onChange={() => handleToggleLearner(learner.id)}
                        className="w-4 h-4 rounded border-light-border-strong text-primary focus:ring-primary"
                      />
                      <span className="w-8 h-8 rounded-full bg-indigo-tint text-on-indigo-tint text-xs font-semibold flex items-center justify-center shrink-0">
                        {learner.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-light-on-surface truncate">
                          {learner.name}
                        </p>
                        <p className="text-xs text-light-on-surface-muted truncate">
                          {learner.id} · {learner.programme} · {learner.grade}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedLearners.length > 0 && (
              <div className="p-3 bg-primary-tint/20 border border-primary-tint rounded-lg">
                <p className="text-sm text-primary font-medium">
                  {selectedLearners.length} learner(s) selected
                </p>
              </div>
            )}
          </section>

          {/* Submit */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-light-border">
            <button
              type="button"
              onClick={() => setIsEnrollModalOpen(false)}
              className="min-h-[44px] px-4 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedLearners.length === 0 || !selectedClassId}
              className="min-h-[44px] px-4 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Enroll Learners
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
