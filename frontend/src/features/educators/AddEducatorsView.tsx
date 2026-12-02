'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  User,
  GraduationCap,
  Award,
  Info,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';

export function AddEducatorView() {
  const { educators, addEducator, switchView, showToast } = useInstitution();

  const [title, setTitle] = useState('Dr.');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('Female');
  const [address, setAddress] = useState('');

  const [employeeId, setEmployeeId] = useState('');
  const [dept, setDept] = useState('Physics');
  const [position, setPosition] = useState('Senior Educator');
  const [empType, setEmpType] = useState<'Full-Time' | 'Part-Time'>('Full-Time');
  const [joiningDate, setJoiningDate] = useState('2026-09-01');
  const [salary, setSalary] = useState('');

  const [degree, setDegree] = useState('Ph.D.');
  const [specialization, setSpecialization] = useState('');
  const [university, setUniversity] = useState('');
  const [gradYear, setGradYear] = useState('');

  const [experience, setExperience] = useState('');
  const [office, setOffice] = useState('');
  const [subjects, setSubjects] = useState('');
  const [bio, setBio] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fullName = [title.trim(), firstName.trim(), lastName.trim()]
      .filter(Boolean)
      .join(' ');
    if (!fullName) return;

    const finalId = employeeId.trim() || `EDU-2026-0${40 + educators.length}`;

    addEducator({
      id: finalId,
      name: fullName,
      title: title.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      dept,
      position,
      type: empType,
      courses: 0,
      status: 'Pending Review',
      degree,
      email:
        email.trim() ||
        `${firstName.trim().toLowerCase()}.${lastName.trim().toLowerCase()}@adadischolar.edu.et`,
      phone: phone.trim() || '+251 911 234 567',
      dob,
      gender,
      address: address.trim() || 'Addis Ababa, Ethiopia',
      joiningDate,
      salary,
      specialization: specialization.trim(),
      university: university.trim() || 'Addis Ababa University',
      gradYear,
      experience: experience || '4',
      office: office.trim() || 'Academic Hall',
      subjects: subjects.trim(),
      bio: bio.trim() || `${dept} educator at Addis Ababa Science & Technology Academy.`,
      avatarBg: 'bg-primary-tint text-on-primary-tint',
    });

    showToast(`Educator "${fullName}" added (Pending Review)`, 'success');
    switchView('educators-all', 'All Educators');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Add New Educator
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Register a verified educator or curriculum author.
          </p>
        </div>
        <button
          type="button"
          onClick={() => switchView('educators-all', 'All Educators')}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle self-start sm:self-auto whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Educators</span>
        </button>
      </section>

      <section className="bg-light-surface border border-light-border rounded-xl p-6">
        <div className="pb-4 mb-6 border-b border-light-border">
          <h2 className="text-[22px] leading-[30px] font-semibold text-light-on-surface">
            Educator Registration
          </h2>
          <p className="text-sm text-light-on-surface-secondary">
            Fields marked with * are required for institutional verification.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          {/* Section 1: Personal Information */}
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
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  placeholder="e.g., Alemayehu"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Last Name *</span>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g., Bekele"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  placeholder="educator@adadischolar.edu.et"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Phone Number *</span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251 911 234 567"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Date of Birth</span>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Gender</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5 md:col-span-2">
                <span className="text-sm font-semibold text-light-on-surface">Address</span>
                <textarea
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter full address"
                  className="w-full px-3 py-2 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
            </div>
          </div>

          {/* Section 2: Academic Information */}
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
                  required
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  placeholder="e.g., EDU-2026-091"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong font-mono text-sm text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Department *</span>
                <select
                  required
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-light-on-surface">Monthly Salary</span>
                <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong focus-within:ring-2 focus-within:ring-primary overflow-hidden">
                  <span className="px-3 h-full flex items-center bg-light-surface border-e border-light-border font-mono text-sm text-light-on-surface-secondary">
                    ETB
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-full px-3 bg-transparent text-base text-light-on-surface tabular-nums focus:outline-none"
                  />
                </div>
              </label>
            </div>
          </div>

          {/* Section 3: Educational Background */}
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
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  placeholder="e.g., Applied Physics"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  placeholder="Name of university"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  placeholder="YYYY"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong font-mono text-sm text-light-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
            </div>
          </div>

          {/* Section 4: Additional Information */}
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
                  placeholder="Years"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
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
                  placeholder="e.g., Room 301, Building A"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  placeholder="e.g., Quantum Mechanics, Thermodynamics"
                  className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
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
                  placeholder="Brief description about the educator's background and expertise"
                  className="w-full px-3 py-2 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-light-border">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Save Educator</span>
            </button>
            <button
              type="button"
              onClick={() => switchView('educators-all', 'All Educators')}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle"
            >
              <span>Cancel</span>
            </button>
            <button
              type="reset"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface-secondary text-sm font-semibold hover:bg-light-surface-subtle"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset Form</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
