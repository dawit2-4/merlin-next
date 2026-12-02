'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_CLASSES,
  INITIAL_CONTENT,
  INITIAL_EDUCATORS,
  INITIAL_INSTITUTION,
  INITIAL_LEARNERS,
  INITIAL_NOTIFICATIONS,
} from '@/constants/initialData';
import type {
  AcademicModule,
  ClassSection,
  Educator,
  InstitutionProfile,
  LanguageCode,
  Learner,
  ModuleStatus,
  NotificationItem,
  ToastItem,
  ViewId,
} from '@/types/institution';
import {
  institutionPortalService,
  type InstitutionMemberResponse,
  type InstitutionProfileResponse,
} from '@/features/institution/services/institutionPortalService';

interface InstitutionContextValue {
  activeView: ViewId;
  breadcrumbLabel: string;
  switchView: (view: ViewId, label: string) => void;

  // Learners (connected to backend)
  learners: Learner[];
  selectedLearnerId: string;
  setSelectedLearnerId: (id: string) => void;
  openLearnerProfile: (id: string) => void;
  openEditLearner: (id: string) => void;
  addLearner: (learner: Learner) => void;
  updateLearner: (id: string, updates: Partial<Learner>) => void;
  deleteLearner: (id: string) => void;
  isLearnersLoading: boolean;
  learnersError: string | null;
  refreshLearners: () => Promise<void>;

  // Educators (connected to backend)
  educators: Educator[];
  selectedEducatorId: string;
  setSelectedEducatorId: (id: string) => void;
  openEducatorProfile: (id: string) => void;
  openEditEducator: (id: string) => void;
  addEducator: (educator: Educator) => void;
  updateEducator: (id: string, updates: Partial<Educator>) => void;
  deleteEducator: (id: string) => void;
  isEducatorsLoading: boolean;
  educatorsError: string | null;
  refreshEducators: () => Promise<void>;

  // Modules/Content (mock data - backend not implemented)
  modules: AcademicModule[];
  selectedReviewId: string;
  setSelectedReviewId: (id: string) => void;
  openReviewForModule: (id: string) => void;
  addModule: (mod: AcademicModule) => void;
  updateModuleStatus: (id: string, status: ModuleStatus) => void;

  // Classes (mock data - backend not implemented)
  classes: ClassSection[];
  addClassSection: (cls: ClassSection) => void;

  // Institution Profile (connected to backend)
  institution: InstitutionProfile;
  updateInstitution: (updates: Partial<InstitutionProfile>) => void;
  isInstitutionLoading: boolean;
  institutionError: string | null;
  refreshInstitution: () => Promise<void>;

  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;

  // Notifications (mock data - backend not implemented)
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;

  isEnrollModalOpen: boolean;
  setIsEnrollModalOpen: (open: boolean) => void;
  isCreateClassModalOpen: boolean;
  setIsCreateClassModalOpen: (open: boolean) => void;

  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  mobileDrawerOpen: boolean;
  setMobileDrawerOpen: (open: boolean) => void;
}

const InstitutionContext = createContext<InstitutionContextValue | null>(null);

const STORAGE_KEY = 'adadinext_portal_state_v1';
const VALID_LANGUAGES: ReadonlySet<LanguageCode> = new Set<LanguageCode>(['en', 'am', 'om', 'ti', 'ar']);

// ============================================
// Mappers: Backend Response -> Frontend Types
// ============================================

function mapBackendMemberToLearner(member: InstitutionMemberResponse): Learner {
  // Determine status display
  let status: 'Verified' | 'Pending Review' = 'Verified';
  if (member.status === 'pending' || member.status === 'revoked') {
    status = 'Pending Review';
  } else if (member.status === 'suspended') {
    status = 'Pending Review'; // Map suspended to pending review for UI
  }

  // Calculate progress based on membership type or use default
  const progress = '75%'; // Would come from actual course progress in future

  // Generate avatar background class based on role or index
  const avatarBgClasses = [
    'bg-indigo-tint text-on-indigo-tint',
    'bg-primary-tint text-on-primary-tint',
    'bg-success-tint text-on-success-tint',
    'bg-warning-tint text-on-warning-tint',
    'bg-error-tint text-on-error-tint',
  ];
  const avatarBg = avatarBgClasses[Math.abs(member.id.charCodeAt(0)) % avatarBgClasses.length];

  return {
    id: member.id,
    name: member.name,
    programme: member.department || 'General Studies',
    grade: 'Grade 10', // Would come from learner profile in future
    status,
    progress,
    phone: member.phone || '',
    email: member.email,
    avatarBg,
    dob: '2008-01-01', // Would come from user profile
    gender: 'Not specified',
    address: member.department || '',
    city: '',
    state: '',
    postal: '',
    enrollmentDate: member.joined_at ? new Date(member.joined_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'Unknown',
    expectedGraduation: 'June 2027',
    advisor: '',
    gpa: '3.50',
    attendance: '90%',
    credits: '60/120',
    standing: 'Good Standing',
    emergencyName: '',
    emergencyPhone: '',
    emergencyEmail: '',
    username: member.email.split('@')[0],
    role: 'Learner',
  };
}

function mapBackendMemberToEducator(member: InstitutionMemberResponse): Educator {
  const primaryRole = member.roles.find(r => r.slug === member.primary_role) || member.roles[0];

  // Determine status display
  let status: 'Verified' | 'Pending Review' = 'Verified';
  if (member.status === 'pending' || member.status === 'revoked') {
    status = 'Pending Review';
  } else if (member.status === 'suspended') {
    status = 'Pending Review';
  }

  const avatarBgClasses = [
    'bg-indigo-tint text-on-indigo-tint',
    'bg-primary-tint text-on-primary-tint',
    'bg-success-tint text-on-success-tint',
    'bg-warning-tint text-on-warning-tint',
    'bg-error-tint text-on-error-tint',
  ];
  const avatarBg = avatarBgClasses[Math.abs(member.id.charCodeAt(0)) % avatarBgClasses.length];

  return {
    id: member.id,
    name: member.name,
    title: member.headline || '',
    firstName: member.name.split(' ')[0],
    lastName: member.name.split(' ').slice(1).join(' ') || '',
    dept: member.department || primaryRole?.name || 'Education',
    position: member.membership_type === 'employee' ? 'Full-Time' : 'Part-Time',
    type: member.membership_type === 'employee' ? 'Full-Time' : 'Part-Time',
    courses: 0, // Would come from course assignments in future
    status,
    degree: member.qualification_summary || 'Not specified',
    email: member.email,
    phone: member.phone,
    dob: '',
    gender: '',
    address: '',
    joiningDate: member.joined_at ? new Date(member.joined_at).toISOString().split('T')[0] : '',
    salary: '',
    officeHours: '',
    specialization: member.qualification_summary || '',
    university: '',
    gradYear: '',
    experience: member.years_of_experience?.toString() || '0',
    office: '',
    subjects: '',
    bio: member.bio || '',
    researchInterests: '',
    publications: '',
    avatarBg,
  };
}

function mapBackendInstitutionToProfile(inst: InstitutionProfileResponse): InstitutionProfile {
  const profile = inst.profile;
  const rep = inst.representative;
  // Extract representative name from user email or use fallback
  const repUser = rep?.user;
  const repEmail = repUser?.email || '';
  const repName = repEmail ? repEmail.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Institution Representative';
  return {
    name: inst.name,
    institutionId: inst.id,
    academicYear: '2026–2027', // Would come from settings in future
    currentTerm: 'Term 2 2026', // Would come from settings in future
    charterValidThrough: 'June 30, 2027',
    ministryLicense: profile?.registration_number || 'MOE-AA-2024-8812',
    region: `${profile?.city || ''}, ${profile?.country_code || 'Ethiopia'}`.trim(),
    reviewSlaHours: 24,
    autoApproveVerifiedEducators: false,
    emailAlertsEnabled: true,
    smsGuardianAlerts: true,
    representative: rep ? {
      id: rep.id,
      userId: rep.user_id,
      email: repEmail,
      name: repName,
    } : undefined,
  };
}

// ============================================
// Provider
// ============================================

export function InstitutionProvider({ children }: { children: React.ReactNode }) {
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [breadcrumbLabel, setBreadcrumbLabel] = useState<string>('Overview Dashboard');

  // Learners state
  const [learners, setLearners] = useState<Learner[]>(INITIAL_LEARNERS);
  const [selectedLearnerId, setSelectedLearnerId] = useState<string>(INITIAL_LEARNERS[0]?.id || '');
  const [isLearnersLoading, setIsLearnersLoading] = useState(false);
  const [learnersError, setLearnersError] = useState<string | null>(null);

  // Educators state
  const [educators, setEducators] = useState<Educator[]>(INITIAL_EDUCATORS);
  const [selectedEducatorId, setSelectedEducatorId] = useState<string>(INITIAL_EDUCATORS[0]?.id || '');
  const [isEducatorsLoading, setIsEducatorsLoading] = useState(false);
  const [educatorsError, setEducatorsError] = useState<string | null>(null);

  // Modules/Content (mock - not implemented in backend)
  const [modules, setModules] = useState<AcademicModule[]>(INITIAL_CONTENT);
  const [selectedReviewId, setSelectedReviewId] = useState<string>(INITIAL_CONTENT[0]?.id || '');

  // Classes (mock - not implemented in backend)
  const [classes, setClasses] = useState<ClassSection[]>(INITIAL_CLASSES);

  // Institution Profile
  const [institution, setInstitution] = useState<InstitutionProfile>(INITIAL_INSTITUTION);
  const [isInstitutionLoading, setIsInstitutionLoading] = useState(false);
  const [institutionError, setInstitutionError] = useState<string | null>(null);

  // Notifications (mock - not implemented in backend)
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);

  const [language, setLanguageState] = useState<LanguageCode>('en');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [isCreateClassModalOpen, setIsCreateClassModalOpen] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Track current institution ID for API calls
  const [currentInstitutionId, setCurrentInstitutionId] = useState<string | null>(null);

  // ============================================
  // Data Fetching Functions
  // ============================================

  const fetchInstitution = useCallback(async () => {
    setIsInstitutionLoading(true);
    setInstitutionError(null);
    try {
      const data = await institutionPortalService.getMyInstitution();
      if (data) {
        const mapped = mapBackendInstitutionToProfile(data);
        setInstitution(mapped);
        setCurrentInstitutionId(data.id);
        // Also persist to localStorage for offline support
        if (typeof window !== 'undefined') {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              parsed.institution = mapped;
              window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
            } catch {
              // Ignore
            }
          }
        }
      } else {
        // No institution found for this user - keep mock data
        setInstitutionError('No institution found for your account');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load institution';
      setInstitutionError(message);
      // Keep mock data as fallback
    } finally {
      setIsInstitutionLoading(false);
    }
  }, []);

  const fetchLearners = useCallback(async () => {
    if (!currentInstitutionId) return;
    setIsLearnersLoading(true);
    setLearnersError(null);
    try {
      const response = await institutionPortalService.listLearners(currentInstitutionId, { limit: 100 });
      const mapped = response.items.map(mapBackendMemberToLearner);
      setLearners(mapped.length > 0 ? mapped : INITIAL_LEARNERS);
      // Persist to localStorage
      if (typeof window !== 'undefined') {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            parsed.learners = mapped.length > 0 ? mapped : INITIAL_LEARNERS;
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          } catch {
            // Ignore
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load learners';
      setLearnersError(message);
      // Keep mock data as fallback
      setLearners(INITIAL_LEARNERS);
    } finally {
      setIsLearnersLoading(false);
    }
  }, [currentInstitutionId]);

  const fetchEducators = useCallback(async () => {
    if (!currentInstitutionId) return;
    setIsEducatorsLoading(true);
    setEducatorsError(null);
    try {
      const response = await institutionPortalService.listEducators(currentInstitutionId, { limit: 100 });
      const mapped = response.items.map(mapBackendMemberToEducator);
      setEducators(mapped.length > 0 ? mapped : INITIAL_EDUCATORS);
      // Persist to localStorage
      if (typeof window !== 'undefined') {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            parsed.educators = mapped.length > 0 ? mapped : INITIAL_EDUCATORS;
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          } catch {
            // Ignore
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load educators';
      setEducatorsError(message);
      // Keep mock data as fallback
      setEducators(INITIAL_EDUCATORS);
    } finally {
      setIsEducatorsLoading(false);
    }
  }, [currentInstitutionId]);

  // ============================================
  // Initial Load & Hydration
  // ============================================

  // Hydrate persisted state from localStorage safely
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.learners) && parsed.learners.length > 0) {
            setLearners(parsed.learners);
          }
          if (Array.isArray(parsed.educators) && parsed.educators.length > 0) {
            setEducators(parsed.educators);
          }
          if (Array.isArray(parsed.modules) && parsed.modules.length > 0) {
            setModules(parsed.modules);
          }
          if (Array.isArray(parsed.classes) && parsed.classes.length > 0) {
            setClasses(parsed.classes);
          }
          if (parsed.institution) {
            setInstitution((prev) => ({ ...prev, ...parsed.institution }));
          }
          if (parsed.language && VALID_LANGUAGES.has(parsed.language)) {
            setLanguageState(parsed.language);
          }
        }
      } catch {
        // Ignore malformed storage
      }
      setHydrated(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Fetch real data after hydration
  useEffect(() => {
    if (!hydrated) return;
    fetchInstitution();
  }, [hydrated, fetchInstitution]);

  // Fetch learners/educators when institution ID is available
  useEffect(() => {
    if (!currentInstitutionId) return;
    fetchLearners();
    fetchEducators();
  }, [currentInstitutionId, fetchLearners, fetchEducators]);

  // Persist changes to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          learners,
          educators,
          modules,
          classes,
          institution,
          language,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [hydrated, learners, educators, modules, classes, institution, language]);

  // Apply lang + dir to documentElement while portal is mounted
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('lang', language);
    html.setAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
    return () => {
      html.setAttribute('lang', 'en');
      html.setAttribute('dir', 'ltr');
    };
  }, [language]);

  // Keep selectedLearnerId pointing to an existing learner after deletions/hydration
  useEffect(() => {
    if (learners.length > 0 && !learners.some((l) => l.id === selectedLearnerId)) {
      setSelectedLearnerId(learners[0].id);
    }
  }, [learners, selectedLearnerId]);

  // Keep selectedEducatorId pointing to an existing educator after deletions/hydration
  useEffect(() => {
    if (educators.length > 0 && !educators.some((e) => e.id === selectedEducatorId)) {
      setSelectedEducatorId(educators[0].id);
    }
  }, [educators, selectedEducatorId]);

  // ============================================
  // Actions
  // ============================================

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastItem['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const switchView = useCallback((view: ViewId, label: string) => {
    setActiveView(view);
    setBreadcrumbLabel(label);
    setMobileDrawerOpen(false);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const openLearnerProfile = useCallback(
    (id: string) => {
      setSelectedLearnerId(id);
      switchView('learners-profile', 'Learner Profile');
    },
    [switchView]
  );

  const openEditLearner = useCallback(
    (id: string) => {
      setSelectedLearnerId(id);
      switchView('learners-edit', 'Edit Learner');
    },
    [switchView]
  );

  const addLearner = useCallback((learner: Learner) => {
    setLearners((prev) => [learner, ...prev]);
    setSelectedLearnerId(learner.id);
  }, []);

  const updateLearner = useCallback((id: string, updates: Partial<Learner>) => {
    setLearners((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
  }, []);

  const deleteLearner = useCallback((id: string) => {
    setLearners((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const openEducatorProfile = useCallback(
    (id: string) => {
      setSelectedEducatorId(id);
      switchView('educators-profile', 'Educator Profile');
    },
    [switchView]
  );

  const openEditEducator = useCallback(
    (id: string) => {
      setSelectedEducatorId(id);
      switchView('educators-edit', 'Edit Educator');
    },
    [switchView]
  );

  const addEducator = useCallback((educator: Educator) => {
    setEducators((prev) => [educator, ...prev]);
    setSelectedEducatorId(educator.id);
  }, []);

  const updateEducator = useCallback((id: string, updates: Partial<Educator>) => {
    setEducators((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
  }, []);

  const deleteEducator = useCallback((id: string) => {
    setEducators((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const openReviewForModule = useCallback(
    (id: string) => {
      setSelectedReviewId(id);
      switchView('content-review', 'Review Queue');
    },
    [switchView]
  );

  const addModule = useCallback((mod: AcademicModule) => {
    setModules((prev) => [mod, ...prev]);
    setSelectedReviewId(mod.id);
  }, []);

  const updateModuleStatus = useCallback((id: string, status: ModuleStatus) => {
    setModules((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
  }, []);

  const addClassSection = useCallback((cls: ClassSection) => {
    setClasses((prev) => [cls, ...prev]);
  }, []);

  const updateInstitution = useCallback((updates: Partial<InstitutionProfile>) => {
    setInstitution((prev) => ({ ...prev, ...updates }));
  }, []);

  const setLanguage = useCallback(
    (lang: LanguageCode) => {
      setLanguageState(lang);
      if (lang === 'ar') {
        showToast('تم التبديل إلى العربية (RTL)', 'success');
      } else {
        showToast(`Language switched to ${lang.toUpperCase()}`, 'success');
      }
    },
    [showToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const refreshInstitution = useCallback(async () => {
    await fetchInstitution();
  }, [fetchInstitution]);

  const refreshLearners = useCallback(async () => {
    await fetchLearners();
  }, [fetchLearners]);

  const refreshEducators = useCallback(async () => {
    await fetchEducators();
  }, [fetchEducators]);

  return (
    <InstitutionContext.Provider
      value={{
        activeView,
        breadcrumbLabel,
        switchView,
        // Learners
        learners,
        selectedLearnerId,
        setSelectedLearnerId,
        openLearnerProfile,
        openEditLearner,
        addLearner,
        updateLearner,
        deleteLearner,
        isLearnersLoading,
        learnersError,
        refreshLearners,
        // Educators
        educators,
        selectedEducatorId,
        setSelectedEducatorId,
        openEducatorProfile,
        openEditEducator,
        addEducator,
        updateEducator,
        deleteEducator,
        isEducatorsLoading,
        educatorsError,
        refreshEducators,
        // Modules/Content
        modules,
        selectedReviewId,
        setSelectedReviewId,
        openReviewForModule,
        addModule,
        updateModuleStatus,
        // Classes
        classes,
        addClassSection,
        // Institution
        institution,
        updateInstitution,
        isInstitutionLoading,
        institutionError,
        refreshInstitution,
        // Language
        language,
        setLanguage,
        // Notifications
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        // Toasts
        toasts,
        showToast,
        dismissToast,
        // Modals
        isEnrollModalOpen,
        setIsEnrollModalOpen,
        isCreateClassModalOpen,
        setIsCreateClassModalOpen,
        // UI State
        sidebarCollapsed,
        setSidebarCollapsed,
        mobileDrawerOpen,
        setMobileDrawerOpen,
      }}
    >
      {children}
    </InstitutionContext.Provider>
  );
}

export function useInstitution() {
  const ctx = useContext(InstitutionContext);
  if (!ctx) {
    throw new Error('useInstitution must be used within an InstitutionProvider');
  }
  return ctx;
}