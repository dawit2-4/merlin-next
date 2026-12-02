'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  User,
  GraduationCap,
  Award,
  Info,
  FileText,
  Clock,
  CheckCircle2,
  X,
  Trash2,
} from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { getInitials } from '@/utils/formatters';
import type { VerificationStatus } from '@/types/institution';

export function EditEducatorView() {
  const {
    educators,
    selectedEducatorId,
    updateEducator,
    deleteEducator,
    openEducatorProfile,
    switchView,
    showToast,
  } = useInstitution();

  const edu = educators.find((e) => e.id === selectedEducatorId) || educators[0];
  const inferredParts = edu ? edu.name.split(' ') : [];
  const inferredTitle = inferredParts[0]?.includes('.') ? inferredParts.shift() || 'Dr.' : 'Ms.';

  const [title, setTitle] = useState(edu?.title || inferredTitle);
  const [firstName, setFirstName] = useState(edu?.firstName || inferredParts[0] || '');
  const [lastName, setLastName] = useState(edu?.lastName || inferredParts.slice(1).join(' ') || '');
  const [email, setEmail] = useState(edu?.email || '');
  const [phone, setPhone] = useState(edu?.phone || '+251 91 234 5678');
  const [dob, setDob] = useState(edu?.dob || '1982-05-14');
  const [gender, setGender] = useState(edu?.gender || 'Male');
  const [address, setAddress] = useState(edu?.address || 'Bole Sub-City, Woreda 03, Addis Ababa');
  const [dept, setDept] = useState(edu?.dept || 'Physics');
  const [position, setPosition] = useState(edu?.position || 'Senior Educator');
  const [empType, setEmpType] = useState<'Full-Time' | 'Part-Time'>(edu?.type || 'Full-Time');
  const [joiningDate, setJoiningDate] = useState(edu?.joiningDate || '2018-08-15');
  const [salary, setSalary] = useState(edu?.salary || '32500.00');
  const [status, setStatus] = useState<VerificationStatus>(edu?.status || 'Verified');
  const [officeHours, setOfficeHours] = useState(edu?.officeHours || 'Mon, Wed 2:00 PM - 4:00 PM');
  const [degree, setDegree] = useState(
    edu?.degree === 'M.Sc.' ? 'M.Sc. / M.A.' : edu?.degree || 'Ph.D.'
  );
  const [specialization, setSpecialization] = useState(
    edu?.specialization || (edu ? `Applied ${edu.dept}` : '')
  );
  const [university, setUniversity] = useState(edu?.university || 'Addis Ababa University');
  const [gradYear, setGradYear] = useState(edu?.gradYear || '2014');
  const [experience, setExperience] = useState(edu?.experience || '11');
  const [office, setOffice] = useState(edu?.office || 'Room 301, Building A');
  const [subjects, setSubjects] = useState(
    edu?.subjects || (edu ? `Grade 11 ${edu.dept}, Grade 12 ${edu.dept}` : '')
  );
  const [bio, setBio] = useState(edu?.bio || '');
  const [researchInterests, setResearchInterests] = useState(edu?.researchInterests || '');
  const [publications, setPublications] = useState(edu?.publications || '');

  if (!edu) {
    return (
      <div className="bg-light-surface border border-light-border rounded-xl p-8 text-center">
        <p className="text-base font-semibold text-light-on-surface">No educator selected</p>
        <button
          type="button"
          onClick={() => switchView('educators-all', 'All Educators')}
          className="mt-4 min-h-[40px] px-4 rounded bg-primary text-on-primary text-sm font-semibold"
        >
          Back to All Educators
        </button>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = [title.trim(), firstName.trim(), lastName.trim()]
      .filter(Boolean)
      .join(' ');
    if (!fullName) return;

    updateEducator(edu.id, {
      title: title.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      name: fullName,
      email: email.trim() || edu.email,
      phone: phone.trim(),
      dob,
      gender,
      address: address.trim(),
      dept,
      position,
      type: empType,
      joiningDate,
      salary,
      status,
      officeHours: officeHours.trim(),
      degree,
      specialization: specialization.trim(),
      university: university.trim(),
      gradYear,
      experience,
      office: office.trim(),
      subjects: subjects.trim(),
      bio: bio.trim(),
      researchInterests: researchInterests.trim(),
      publications: publications.trim(),
    });

    showToast(`Educator "${fullName}" updated`, 'success');
    openEducatorProfile(edu.id);
  };

  const handleDelete = () => {
    deleteEducator(edu.id);
    showToast(`Educator "${edu.name}" removed`, 'info');
    switchView('educators-all', 'All Educators');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Edit Educator
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Update faculty member information.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openEducatorProfile(edu.id)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-primary-hover bg-light-surface text-primary-hover text-sm font-semibold hover:bg-primary-tint/40 whitespace-nowrap"
          >
            <Eye className="w-4 h-4" aria-hidden="true" />
            <span>View Profile</span>
          </button>
          <button
            type="button"
            onClick={() => switchView('educators-all', 'All Educators')}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Educators</span>
          </button>
        </div>
      </section>

      <section className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-col gap-8">
        <div className="pb-4 border-b border-light-border flex items-center gap-4">
          <span className="w-12 h-12 rounded-full bg-indigo-tint text-on-indigo-tint text-lg font-semibold flex items-center justify-center shrink-0">
            {getInitials(edu.name)}
          </span>
          <div>
            <h2 className="text-lg font-semibold text-light-on-surface">{edu.name}</h2>
            <p className="text-sm text-light-on-surface-secondary">
              Employee ID: {edu.id} · {edu.dept}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          {/* Personal Information */}
          <div>
            <h3 className="text-lg font-semibold text-primary-hover mb-3 flex items-center gap-1.5">
              <User className="w-4 h-4" aria-hidden="true" />
              <span>Personal Information</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5 md:col-span-2">
                <span className="text-sm font-semibold text-light-on-surface">Title *</span>
                <select
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="Dr.">Dr.</option>
                  <option value="Prof.">Prof.</option>
                  <option value="Mr.">Mr.</option>
                  <option value="Ms.">Ms.</option>
                  <option value="Mx.">Mx.</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">First Name *</span>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Last Name *</span>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Email Address *
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Phone Number *</span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Date of Birth</span>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Gender</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 md:col-span-2">
                <span className="text-sm font-semibold text-light-on-surface">Address</span>
                <textarea
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
            </div>
          </div>

          {/* Academic Information */}
          <div className="pt-6 border-t border-light-border">
            <h3 className="text-lg font-semibold text-primary-hover mb-3 flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" aria-hidden="true" />
              <span>Academic Information</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Employee ID *</span>
                <input
                  type="text"
                  readOnly
                  value={edu.id}
                  className="w-full h-11 px-3 rounded bg-light-border/50 border border-light-border-strong font-mono text-sm text-light-on-surface-muted cursor-not-allowed"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Department *</span>
                <select
                  required
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="Physics">Physics</option>
                  <option value="Chemistry">Chemistry</option>
                  <option value="Mathematics">Mathematics</option>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Languages & Civics">Languages &amp; Civics</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Position *</span>
                <select
                  required
                  value={position}
                  onChange={(e) => setPosition(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="Senior Educator">Senior Educator</option>
                  <option value="Educator">Educator</option>
                  <option value="Assistant Educator">Assistant Educator</option>
                  <option value="Department Lead">Department Lead</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Employment Type *
                </span>
                <select
                  required
                  value={empType}
                  onChange={(e) => setEmpType(e.target.value as 'Full-Time' | 'Part-Time')}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Part-Time">Part-Time</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Joining Date *
                </span>
                <input
                  type="date"
                  required
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Monthly Salary</span>
                <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong overflow-hidden">
                  <span className="px-3 h-full flex items-center bg-light-surface border-e border-light-border font-mono text-sm text-light-on-surface-secondary">
                    ETB
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    className="w-full h-full px-3 bg-transparent text-base text-light-on-surface tabular-nums focus:outline-none"
                  />
                </div>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Employment Status
                </span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as VerificationStatus)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="Verified">Verified (Active)</option>
                  <option value="Pending Review">Pending Review</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Office Hours</span>
                <input
                  type="text"
                  value={officeHours}
                  onChange={(e) => setOfficeHours(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
            </div>
          </div>

          {/* Educational Background */}
          <div className="pt-6 border-t border-light-border">
            <h3 className="text-lg font-semibold text-primary-hover mb-3 flex items-center gap-1.5">
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>Educational Background</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Highest Degree *
                </span>
                <select
                  required
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <option value="Ph.D.">Ph.D.</option>
                  <option value="M.Sc. / M.A.">M.Sc. / M.A.</option>
                  <option value="B.Sc. / B.Ed.">B.Sc. / B.Ed.</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Specialization / Field
                </span>
                <input
                  type="text"
                  value={specialization}
                  onChange={(e) => setSpecialization(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  University / Institution
                </span>
                <input
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Graduation Year
                </span>
                <input
                  type="number"
                  min={1960}
                  max={2026}
                  value={gradYear}
                  onChange={(e) => setGradYear(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong font-mono text-sm text-light-on-surface tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
            </div>
          </div>

          {/* Additional Information */}
          <div className="pt-6 border-t border-light-border">
            <h3 className="text-lg font-semibold text-primary-hover mb-3 flex items-center gap-1.5">
              <Info className="w-4 h-4" aria-hidden="true" />
              <span>Additional Information</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Years of Experience
                </span>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Office Location
                </span>
                <input
                  type="text"
                  value={office}
                  onChange={(e) => setOffice(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 md:col-span-2">
                <span className="text-sm font-semibold text-light-on-surface">
                  Subjects to Teach
                </span>
                <input
                  type="text"
                  value={subjects}
                  onChange={(e) => setSubjects(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 md:col-span-2">
                <span className="text-sm font-semibold text-light-on-surface">
                  Biography / About
                </span>
                <textarea
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
            </div>
          </div>

          {/* Research & Publications */}
          <div className="pt-6 border-t border-light-border">
            <h3 className="text-lg font-semibold text-primary-hover mb-3 flex items-center gap-1.5">
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>Research &amp; Publications</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Research Interests
                </span>
                <textarea
                  rows={3}
                  value={researchInterests}
                  onChange={(e) => setResearchInterests(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">
                  Notable Publications
                </span>
                <textarea
                  rows={3}
                  value={publications}
                  onChange={(e) => setPublications(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </label>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="pt-6 border-t border-light-border">
            <h3 className="text-lg font-semibold text-light-on-surface-secondary mb-2 flex items-center gap-1.5">
              <Clock className="w-4 h-4" aria-hidden="true" />
              <span>Recent Activity</span>
            </h3>
            <div className="p-4 rounded bg-light-surface-subtle border border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-light-on-surface-secondary">
              <div>
                <div>
                  <strong className="text-light-on-surface">Last Profile Update:</strong> December
                  15, 2025
                </div>
                <div>
                  <strong className="text-light-on-surface">Account Created:</strong>{' '}
                  {joiningDate || 'August 15, 2018'}
                </div>
              </div>
              <div className="sm:text-end">
                <div>by Institutional Admin</div>
                <div>
                  <strong className="text-light-on-surface">Last Login:</strong> Today at 9:30 AM
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-light-border">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Update Educator</span>
              </button>
              <button
                type="button"
                onClick={() => switchView('educators-all', 'All Educators')}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Cancel Changes</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-error-tint text-on-error-tint text-sm font-semibold hover:opacity-90"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Delete Educator</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
