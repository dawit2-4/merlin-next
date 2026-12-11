export type ViewId =
  | 'overview'
  | 'academic-dashboard'
  | 'learners-all'
  | 'learners-add'
  | 'learners-edit'
  | 'learners-profile'
  | 'educators-all'
  | 'educators-add'
  | 'educators-edit'
  | 'educators-profile'
  | 'content-all'
  | 'content-add'
  | 'content-review'
  | 'classes'
  | 'analytics'
  | 'reports'
  | 'verification'
  | 'settings';

export type LanguageCode = 'en' | 'am' | 'om' | 'ti' | 'ar';

export type VerificationStatus = 'Verified' | 'Pending Review';

export type ModuleStatus =
  | 'Active'
  | 'Full'
  | 'Inactive'
  | 'Under Review'
  | 'Published'
  | 'Draft';

export interface Learner {
  id: string;
  name: string;
  programme: string;
  grade: string;
  status: VerificationStatus;
  progress: string;
  phone: string;
  email: string;
  avatarBg: string;
  dob: string;
  gender: string;
  address: string;
  city?: string;
  state?: string;
  postal?: string;
  enrollmentDate: string;
  expectedGraduation: string;
  advisor: string;
  gpa: string;
  attendance: string;
  credits: string;
  standing: string;
  emergencyName: string;
  emergencyPhone: string;
  emergencyEmail: string;
  username?: string;
  role?: string;
  facebook?: string;
  twitter?: string;
  linkedin?: string;
  instagram?: string;
  website?: string;
  github?: string;
}

export interface Educator {
  id: string;
  name: string;
  title?: string;
  firstName?: string;
  lastName?: string;
  dept: string;
  position?: string;
  type: 'Full-Time' | 'Part-Time';
  courses: number;
  status: VerificationStatus;
  degree: string;
  email: string;
  phone?: string;
  dob?: string;
  gender?: string;
  address?: string;
  joiningDate?: string;
  salary?: string;
  officeHours?: string;
  specialization?: string;
  university?: string;
  gradYear?: string;
  experience?: string;
  office?: string;
  subjects?: string;
  bio?: string;
  researchInterests?: string;
  publications?: string;
  avatarBg: string;
}

export interface AcademicModule {
  id: string;
  code: string;
  title: string;
  schedule: string;
  subject: string;
  semester: string;
  grade: string;
  author: string;
  avatarBg: string;
  icon: string;
  iconBg: string;
  credits: number;
  learners: number;
  capacity: number;
  barColor: string;
  lessons: number;
  status: ModuleStatus;
  summary: string;
}

export interface ClassSection {
  id: string;
  name: string;
  grade: string;
  stream: string;
  homeroomEducator: string;
  learnerCount: number;
  capacity: number;
  room: string;
  schedule: string;
  status: 'Active' | 'Scheduled';
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  targetView: ViewId;
  targetLabel: string;
  read: boolean;
  timestamp: string;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

export interface InstitutionRepresentative {
  id: string;
  userId: string;
  email: string;
  name: string;
}

export interface InstitutionProfile {
  name: string;
  institutionId: string;
  academicYear: string;
  currentTerm: string;
  charterValidThrough: string;
  ministryLicense: string;
  region: string;
  reviewSlaHours: number;
  autoApproveVerifiedEducators: boolean;
  emailAlertsEnabled: boolean;
  smsGuardianAlerts: boolean;
  representative?: InstitutionRepresentative;
}
