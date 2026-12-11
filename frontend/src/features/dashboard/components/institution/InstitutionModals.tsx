"use client";

import React, { useState } from "react";
import {
  X,
  UserPlus,
  Send,
  Sparkles,
  Calendar,
  Clock,
  MapPin,
  Users,
} from "lucide-react";
import { LearnerItem, CalendarEvent } from "./types";

/* -------------------------------------------------------------------------- */
/* 1. Add Learner Modal                                                       */
/* -------------------------------------------------------------------------- */
interface AddLearnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (learner: Omit<LearnerItem, "id">) => void;
}

export const AddLearnerModal: React.FC<AddLearnerModalProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("Science & Tech");
  const [status, setStatus] = useState<LearnerItem["status"]>("active");
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setError("Please fill out all required fields.");
      return;
    }
    setError("");
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const handle = `@${firstName.trim().toLowerCase()}`;

    onAdd({
      name: fullName,
      handle,
      email: email.trim(),
      department,
      status,
      avatarUrl:
        `https://ui-avatars.com/api/?name=${encodeURIComponent(
          fullName,
        )}&background=ffeedb&color=ff7700`,
      joinedDate: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    });

    // Reset
    setFirstName("");
    setLastName("");
    setEmail("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-slate-200/80 p-6 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-orange-100 text-primary-hover flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </div>
            <h3 className="font-heading font-extrabold text-base text-slate-900">
              Add New Learner
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                First Name *
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="e.g. Almaz"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Last Name *
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="e.g. Tadesse"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. learner@adadiacademy.edu"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department / Program
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none bg-white"
              >
                <option value="Science & Tech">Science & Tech</option>
                <option value="Engineering">Engineering</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Business Studies">Business Studies</option>
                <option value="Literature & Arts">Literature & Arts</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as LearnerItem["status"])}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none bg-white"
              >
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary shadow-button transition-all"
            >
              Confirm &amp; Add Learner
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Add Employee / Educator Modal                                          */
/* -------------------------------------------------------------------------- */
interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (data: { name: string; email: string; department: string; role: string }) => void;
}

export const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("Mathematics Department");
  const [role, setRole] = useState("Instructor");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;

    onAdd({
      name: fullName.trim(),
      email: email.trim(),
      department,
      role,
    });
    setFullName("");
    setEmail("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-slate-200/80 p-6 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="font-heading font-extrabold text-base text-slate-900">
              Add Faculty / Employee
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Dr. Haile Gerima"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Work Email *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. hgerima@adadiacademy.edu"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none bg-white"
              >
                <option value="Mathematics Department">Mathematics</option>
                <option value="Physics & Engineering">Physics &amp; Engineering</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Literature & Languages">Languages</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Designation / Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none bg-white"
              >
                <option value="Instructor">Instructor</option>
                <option value="Assistant Professor">Assistant Professor</option>
                <option value="Department Chair">Department Chair</option>
                <option value="Academic Advisor">Academic Advisor</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all"
            >
              Register Employee
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Send Invite Modal                                                      */
/* -------------------------------------------------------------------------- */
interface SendInviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (emails: string[], role: string) => void;
}

export const SendInviteModal: React.FC<SendInviteModalProps> = ({
  isOpen,
  onClose,
  onSend,
}) => {
  const [emailsText, setEmailsText] = useState("");
  const [targetRole, setTargetRole] = useState("Learners");
  const [personalNote, setPersonalNote] = useState("");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const list = emailsText
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (list.length === 0) return;

    onSend(list, targetRole);
    setEmailsText("");
    setPersonalNote("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-card border border-slate-200/80 p-6 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Send className="w-4 h-4" />
            </div>
            <h3 className="font-heading font-extrabold text-base text-slate-900">
              Send Invitations
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Invite As
            </label>
            <div className="grid grid-cols-3 gap-2">
              {["Learners", "Educators", "Parents"].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setTargetRole(r)}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all ${
                    targetRole === r
                      ? "bg-brand-orange text-on-primary border-brand-orange shadow-xs"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Addresses (separated by commas or new lines) *
            </label>
            <textarea
              required
              rows={3}
              value={emailsText}
              onChange={(e) => setEmailsText(e.target.value)}
              placeholder="e.g. learner1@example.com, learner2@example.com"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Optional Note
            </label>
            <textarea
              rows={2}
              value={personalNote}
              onChange={(e) => setPersonalNote(e.target.value)}
              placeholder="Welcome to Adadi Academy! Please accept this invite to access your academic cohort."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-brand-orange/20 focus:border-brand-orange outline-none resize-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary shadow-button transition-all"
            >
              Send Invitations
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. What's New Release Notes Modal                                          */
/* -------------------------------------------------------------------------- */
interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-card border border-slate-200/80 p-6 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-base text-slate-900">
                What&apos;s New in AdadiNEXT Management
              </h3>
              <p className="text-[11px] text-slate-400">Version 2.4.0 Release Highlights</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/60">
            <span className="inline-block px-2 py-0.5 rounded-md bg-amber-200/70 text-amber-900 text-[10px] font-bold uppercase tracking-wider mb-1.5">
              New Feature
            </span>
            <h4 className="font-heading font-bold text-sm text-slate-900">
              Application Breakdown &amp; Admission Pipeline
            </h4>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Track applicant statuses in real-time. Review operating licenses, verify certificates, and make instant admission decisions with full auditability.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/60">
            <span className="inline-block px-2 py-0.5 rounded-md bg-blue-200/70 text-blue-900 text-[10px] font-bold uppercase tracking-wider mb-1.5">
              Improvement
            </span>
            <h4 className="font-heading font-bold text-sm text-slate-900">
              Interactive Academic Timetable
            </h4>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Organize weekly lecture periods, room assignments, and faculty coordination slots seamlessly on a responsive weekly grid.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/60">
            <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-200/70 text-emerald-900 text-[10px] font-bold uppercase tracking-wider mb-1.5">
              Terminology Enhancement
            </span>
            <h4 className="font-heading font-bold text-sm text-slate-900">
              Learner-Centric Platform Nomenclature
            </h4>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Standardized modern learner-first terminology across all administrative and reporting directories.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-brand-orange hover:bg-brand-orange-hover hover:text-on-primary-hover text-on-primary shadow-button transition-all"
          >
            Got it, thanks!
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Calendar Event Detail Modal                                             */
/* -------------------------------------------------------------------------- */
interface EventDetailModalProps {
  event: CalendarEvent | null;
  onClose: () => void;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  event,
  onClose,
}) => {
  if (!event) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-card border border-slate-200/80 p-5 overflow-hidden">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <span className="font-heading font-extrabold text-sm text-slate-900">
              Schedule Item
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <h4 className="font-heading font-bold text-base text-slate-900">
              {event.title}
            </h4>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>
                {event.day}, {event.timeSlot}
              </span>
            </div>
          </div>

          {event.description && (
            <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
              {event.description}
            </p>
          )}

          {event.location && (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{event.location}</span>
            </div>
          )}

          {event.attendees && event.attendees.length > 0 && (
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Attendees
              </span>
              <div className="flex flex-wrap gap-1">
                {event.attendees.map((a) => (
                  <span
                    key={a}
                    className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 mt-4 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
