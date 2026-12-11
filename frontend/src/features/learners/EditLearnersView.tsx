'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  User,
  ShieldCheck,
  Share2,
  CheckCircle2,
  XCircle,
  Trash2,
  Eye,
  Info,
  Globe,
  AtSign,
  Briefcase,
  Camera,
  Code2,
} from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { getInitials } from '@/utils/formatters';
import type { VerificationStatus } from '@/types/institution';

type TabKey = 'basic' | 'account' | 'social';

export function EditLearnerView() {
  const {
    learners,
    selectedLearnerId,
    updateLearner,
    deleteLearner,
    openLearnerProfile,
    switchView,
    showToast,
  } = useInstitution();

  const learner = learners.find((l) => l.id === selectedLearnerId) || learners[0];

  const [activeTab, setActiveTab] = useState<TabKey>('basic');
  const [name, setName] = useState(learner?.name || '');
  const [programme, setProgramme] = useState(learner?.programme || 'Natural Science');
  const [grade, setGrade] = useState(learner?.grade || 'Grade 12');
  const [dob, setDob] = useState(
    learner?.dob && /^\d{4}-\d{2}-\d{2}$/.test(learner.dob) ? learner.dob : '2008-03-15'
  );
  const [gender, setGender] = useState(learner?.gender || 'Male');
  const [phone, setPhone] = useState(learner?.phone || '');
  const [guardianPhone, setGuardianPhone] = useState(
    learner?.emergencyPhone || learner?.phone || ''
  );
  const [address, setAddress] = useState(learner?.address || '');
  const [city, setCity] = useState(learner?.city || 'Addis Ababa');
  const [stateProvince, setStateProvince] = useState(learner?.state || 'AA');
  const [postal, setPostal] = useState(learner?.postal || '1000');
  const [email, setEmail] = useState(learner?.email || '');
  const [username, setUsername] = useState(
    learner?.username || (learner ? learner.name.toLowerCase().replace(/\s+/g, '') : '')
  );
  const [status, setStatus] = useState<VerificationStatus>(learner?.status || 'Verified');
  const [role, setRole] = useState(learner?.role || 'Learner');
  const [facebook, setFacebook] = useState(learner?.facebook || '');
  const [twitter, setTwitter] = useState(learner?.twitter || '');
  const [linkedin, setLinkedin] = useState(learner?.linkedin || '');
  const [instagram, setInstagram] = useState(learner?.instagram || '');
  const [website, setWebsite] = useState(learner?.website || '');
  const [github, setGithub] = useState(learner?.github || '');

  if (!learner) {
    return (
      <div className="bg-light-surface border border-light-border rounded-xl p-8 text-center">
        <p className="text-base font-semibold text-light-on-surface">No learner selected</p>
        <button
          type="button"
          onClick={() => switchView('learners-all', 'All Learners')}
          className="mt-4 min-h-[40px] px-4 rounded bg-primary text-on-primary text-sm font-semibold"
        >
          Back to All Learners
        </button>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateLearner(learner.id, {
      name: name.trim() || learner.name,
      programme,
      grade: grade.trim() || learner.grade,
      dob,
      gender,
      phone: phone.trim() || learner.phone,
      emergencyPhone: guardianPhone.trim() || learner.emergencyPhone,
      address: address.trim() || learner.address,
      city: city.trim(),
      state: stateProvince.trim(),
      postal: postal.trim(),
      email: email.trim() || learner.email,
      username: username.trim() || learner.username,
      status,
      role,
      facebook: facebook.trim(),
      twitter: twitter.trim(),
      linkedin: linkedin.trim(),
      instagram: instagram.trim(),
      website: website.trim(),
      github: github.trim(),
    });
    showToast(`Updated profile for "${name.trim() || learner.name}"`, 'success');
    openLearnerProfile(learner.id);
  };

  const handleDelete = () => {
    deleteLearner(learner.id);
    showToast(`Removed learner "${learner.name}"`, 'info');
    switchView('learners-all', 'All Learners');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="bg-light-surface border border-light-border rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-full bg-indigo-tint text-on-indigo-tint text-lg font-semibold flex items-center justify-center shrink-0">
            {getInitials(learner.name)}
          </span>
          <div>
            <h1 className="text-[22px] leading-[30px] font-semibold text-light-on-surface">
              Edit Learner — {learner.name}
            </h1>
            <p className="text-sm text-light-on-surface-secondary">
              Learner ID: {learner.id} · {learner.programme} Department
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={learner.status} />
          <button
            type="button"
            onClick={() => switchView('learners-all', 'All Learners')}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>
      </section>

      <section className="bg-light-surface border border-light-border rounded-xl overflow-hidden">
        <div
          role="tablist"
          aria-label="Edit learner sections"
          className="flex flex-wrap border-b border-light-border px-6 pt-3 gap-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'basic'}
            onClick={() => setActiveTab('basic')}
            className={`pb-3 border-b-2 text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'basic'
                ? 'border-primary text-light-on-surface'
                : 'border-transparent text-primary-hover hover:text-light-on-surface'
            }`}
          >
            <User className="w-4 h-4" aria-hidden="true" />
            <span>Basic Information</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'account'}
            onClick={() => setActiveTab('account')}
            className={`pb-3 border-b-2 text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'account'
                ? 'border-primary text-light-on-surface'
                : 'border-transparent text-primary-hover hover:text-light-on-surface'
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Account Information</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'social'}
            onClick={() => setActiveTab('social')}
            className={`pb-3 border-b-2 text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'social'
                ? 'border-primary text-light-on-surface'
                : 'border-transparent text-primary-hover hover:text-light-on-surface'
            }`}
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>Social Information</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-6">
          {activeTab === 'basic' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Learner ID *</span>
                  <input
                    type="text"
                    readOnly
                    value={learner.id}
                    className="w-full h-11 px-3 rounded bg-light-border/50 border border-light-border-strong font-mono text-sm text-light-on-surface-muted cursor-not-allowed"
                  />
                  <span className="text-xs text-light-on-surface-muted">
                    Learner ID cannot be changed
                  </span>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Department *</span>
                  <select
                    value={programme}
                    onChange={(e) => setProgramme(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <option value="Natural Science">Natural Science</option>
                    <option value="Social Science">Social Science</option>
                    <option value="STEM Prep">STEM Prep</option>
                    <option value="Languages & Civics">Languages &amp; Civics</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Course / Grade</span>
                  <input
                    type="text"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Date of Birth *</span>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Gender *</span>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Phone Number *</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">
                    Parent / Guardian Phone
                  </span>
                  <input
                    type="tel"
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5 md:col-span-2">
                  <span className="text-sm font-semibold text-light-on-surface">Address</span>
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full p-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">City</span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">
                    State / Province
                  </span>
                  <input
                    type="text"
                    value={stateProvince}
                    onChange={(e) => setStateProvince(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Postal Code</span>
                  <input
                    type="text"
                    value={postal}
                    onChange={(e) => setPostal(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong font-mono text-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-light-border">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Update Basic Information</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchView('learners-all', 'All Learners')}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle"
                >
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">
                    Email Address *
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Username *</span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Account Status</span>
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
                  <span className="text-sm font-semibold text-light-on-surface">Role</span>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <option value="Learner">Learner</option>
                    <option value="Class Representative">Class Representative</option>
                  </select>
                </label>
              </div>

              <div className="p-3 rounded bg-indigo-tint text-on-indigo-tint text-sm flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong>Last Login:</strong> Today at 9:15 AM from Addis Ababa Campus Network
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-light-border">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Update Account Information</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'social' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">
                    Facebook Profile
                  </span>
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong overflow-hidden">
                    <span className="px-3 h-full flex items-center bg-light-surface border-e border-light-border text-light-on-surface-secondary">
                      <Globe className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <input
                      type="url"
                      value={facebook}
                      onChange={(e) => setFacebook(e.target.value)}
                      placeholder="https://facebook.com/username"
                      className="w-full h-full px-3 bg-transparent text-base text-light-on-surface focus:outline-none"
                    />
                  </div>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">
                    Twitter Profile
                  </span>
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong overflow-hidden">
                    <span className="px-3 h-full flex items-center bg-light-surface border-e border-light-border text-light-on-surface-secondary">
                      <AtSign className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <input
                      type="url"
                      value={twitter}
                      onChange={(e) => setTwitter(e.target.value)}
                      placeholder="https://twitter.com/username"
                      className="w-full h-full px-3 bg-transparent text-base text-light-on-surface focus:outline-none"
                    />
                  </div>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">
                    LinkedIn Profile
                  </span>
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong overflow-hidden">
                    <span className="px-3 h-full flex items-center bg-light-surface border-e border-light-border text-light-on-surface-secondary">
                      <Briefcase className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <input
                      type="url"
                      value={linkedin}
                      onChange={(e) => setLinkedin(e.target.value)}
                      placeholder="https://linkedin.com/in/username"
                      className="w-full h-full px-3 bg-transparent text-base text-light-on-surface focus:outline-none"
                    />
                  </div>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">
                    Instagram Profile
                  </span>
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong overflow-hidden">
                    <span className="px-3 h-full flex items-center bg-light-surface border-e border-light-border text-light-on-surface-secondary">
                      <Camera className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <input
                      type="url"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder="https://instagram.com/username"
                      className="w-full h-full px-3 bg-transparent text-base text-light-on-surface focus:outline-none"
                    />
                  </div>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">
                    Personal Website
                  </span>
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong overflow-hidden">
                    <span className="px-3 h-full flex items-center bg-light-surface border-e border-light-border text-light-on-surface-secondary">
                      <Globe className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://example.com"
                      className="w-full h-full px-3 bg-transparent text-base text-light-on-surface focus:outline-none"
                    />
                  </div>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">GitHub Profile</span>
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong overflow-hidden">
                    <span className="px-3 h-full flex items-center bg-light-surface border-e border-light-border text-light-on-surface-secondary">
                      <Code2 className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <input
                      type="url"
                      value={github}
                      onChange={(e) => setGithub(e.target.value)}
                      placeholder="https://github.com/username"
                      className="w-full h-full px-3 bg-transparent text-base text-light-on-surface focus:outline-none"
                    />
                  </div>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-light-border">
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Update Social Information</span>
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-error-tint text-on-error-tint text-sm font-semibold hover:opacity-90"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  <span>Delete Learner</span>
                </button>
                <button
                  type="button"
                  onClick={() => openLearnerProfile(learner.id)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>View Profile</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
