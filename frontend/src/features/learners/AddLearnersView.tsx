'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  User,
  ShieldCheck,
  Share2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  CheckCheck,
  Globe,
  AtSign,
  Briefcase,
  Camera,
  Code2,
} from 'lucide-react';
import { useInstitution } from '@/store/InstitutionContext';
import type { VerificationStatus } from '@/types/institution';

type TabKey = 'basic' | 'account' | 'social';

export function AddLearnerView() {
  const { learners, addLearner, switchView, showToast } = useInstitution();
  const [activeTab, setActiveTab] = useState<TabKey>('basic');

  const [fullName, setFullName] = useState('');
  const [learnerId, setLearnerId] = useState('');
  const [programme, setProgramme] = useState('Natural Science');
  const [course, setCourse] = useState('Grade 12');
  const [dob, setDob] = useState('2008-03-15');
  const [gender, setGender] = useState('Female');
  const [phone, setPhone] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateProvince, setStateProvince] = useState('');
  const [postal, setPostal] = useState('');

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [status, setStatus] = useState<VerificationStatus>('Verified');
  const [role, setRole] = useState('Learner');

  const [facebook, setFacebook] = useState('');
  const [twitter, setTwitter] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [instagram, setInstagram] = useState('');
  const [website, setWebsite] = useState('');
  const [github, setGithub] = useState('');

  const resetForm = () => {
    setFullName('');
    setLearnerId('');
    setProgramme('Natural Science');
    setCourse('Grade 12');
    setDob('2008-03-15');
    setGender('Female');
    setPhone('');
    setGuardianPhone('');
    setAddress('');
    setCity('');
    setStateProvince('');
    setPostal('');
    setEmail('');
    setUsername('');
    setStatus('Verified');
    setRole('Learner');
    setFacebook('');
    setTwitter('');
    setLinkedin('');
    setInstagram('');
    setWebsite('');
    setGithub('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setActiveTab('basic');
      showToast('Please enter the learner full name', 'warning');
      return;
    }

    const finalId = learnerId.trim() || `LRN-2026-0${450 + learners.length}`;
    const addressParts = [address.trim(), city.trim(), stateProvince.trim(), postal.trim()].filter(
      Boolean
    );

    addLearner({
      id: finalId,
      name: trimmedName,
      programme: programme || 'Natural Science',
      grade: course.trim() || 'Grade 12',
      status,
      progress: '0%',
      phone: phone.trim() || '+251 91 000 0000',
      email:
        email.trim() ||
        `${trimmedName.toLowerCase().replace(/\s+/g, '.')}@adadischolar.edu.et`,
      avatarBg: 'bg-primary-tint text-on-primary-tint',
      dob: dob || '2008-01-01',
      gender: gender || 'Not specified',
      address: addressParts.join(', ') || 'Addis Ababa, Ethiopia',
      city: city.trim() || 'Addis Ababa',
      state: stateProvince.trim() || 'AA',
      postal: postal.trim() || '1000',
      enrollmentDate: 'November 2026',
      expectedGraduation: 'June 2028',
      advisor: 'Dr. Dawit Tesfaye',
      gpa: '3.60',
      attendance: '100%',
      credits: '18/120',
      standing: 'Good Standing',
      emergencyName: 'Parent / Guardian',
      emergencyPhone: guardianPhone.trim() || phone.trim() || '+251 91 000 0000',
      emergencyEmail: 'guardian@example.et',
      username: username.trim() || trimmedName.toLowerCase().replace(/\s+/g, ''),
      role,
      facebook: facebook.trim(),
      twitter: twitter.trim(),
      linkedin: linkedin.trim(),
      instagram: instagram.trim(),
      website: website.trim(),
      github: github.trim(),
    });

    showToast(`Learner "${trimmedName}" registered (${status})`, 'success');
    switchView('learners-all', 'All Learners');
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-9 font-bold tracking-tight text-light-on-surface">
            Add New Learner
          </h1>
          <p className="text-base text-light-on-surface-secondary">
            Register a new learner into the institution portal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => switchView('learners-all', 'All Learners')}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-light-surface text-light-on-surface border border-light-border-strong text-sm font-semibold hover:bg-light-surface-subtle self-start sm:self-auto whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Learners</span>
        </button>
      </section>

      <section className="bg-light-surface border border-light-border rounded-xl overflow-hidden">
        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Add learner sections"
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
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Learner ID *</span>
                  <input
                    type="text"
                    value={learnerId}
                    onChange={(e) => setLearnerId(e.target.value)}
                    placeholder="e.g., LRN-2026-0460"
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong font-mono text-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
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
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    placeholder="e.g., Grade 12"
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
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Phone Number *</span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+251 91 234 5678"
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
                    placeholder="+251 91 112 2334"
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5 md:col-span-2">
                  <span className="text-sm font-semibold text-light-on-surface">Address</span>
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter address"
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
                    placeholder="Addis Ababa"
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
                    placeholder="AA"
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Postal Code</span>
                  <input
                    type="text"
                    value={postal}
                    onChange={(e) => setPostal(e.target.value)}
                    placeholder="1000"
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong font-mono text-sm text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-light-border">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('account');
                    showToast('Basic information saved', 'success');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Save &amp; Continue</span>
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
                    placeholder="learner@adadischolar.edu.et"
                    className="w-full h-11 px-3 rounded bg-light-surface-subtle border border-light-border-strong text-base text-light-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-light-on-surface">Username *</span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter username"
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

              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-light-border">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('social');
                    showToast('Account information saved', 'success');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover hover:text-on-primary-hover"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Save &amp; Continue</span>
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded border border-light-border-strong bg-light-surface text-light-on-surface text-sm font-semibold hover:bg-light-surface-subtle"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>Reset</span>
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
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong focus-within:ring-2 focus-within:ring-primary overflow-hidden">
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
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong focus-within:ring-2 focus-within:ring-primary overflow-hidden">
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
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong focus-within:ring-2 focus-within:ring-primary overflow-hidden">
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
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong focus-within:ring-2 focus-within:ring-primary overflow-hidden">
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
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong focus-within:ring-2 focus-within:ring-primary overflow-hidden">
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
                  <div className="flex items-center h-11 rounded bg-light-surface-subtle border border-light-border-strong focus-within:ring-2 focus-within:ring-primary overflow-hidden">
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
                  <CheckCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Complete Registration</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
