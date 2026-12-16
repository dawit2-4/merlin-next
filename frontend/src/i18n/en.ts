/**
 * English dictionary — the source of truth for translation keys.
 *
 * Every user-facing string on a translated surface gets a key here;
 * other languages (see am.ts) provide a partial dictionary and any
 * missing key falls back to this English text, never a raw key.
 * `{name}` placeholders are interpolated by translate().
 */
export const en = {
  // ---- Common ---------------------------------------------------------
  "common.signIn": "Sign In",
  "common.signUp": "Sign Up",
  "common.signOut": "Sign out",
  "common.getStarted": "Get Started",
  "common.browseCourses": "Browse Courses",
  "common.exploreCourses": "Explore Courses",
  "common.tryAgain": "Try again",
  "common.cancel": "Cancel",
  "common.save": "Save",
  "common.loading": "Loading…",
  "common.course": "Course",
  "common.learner": "Learner",
  "common.parent": "Parent",
  "common.educator": "Educator",
  "common.institution": "Institution",
  "common.selectLanguage": "Select language",

  // ---- Roles ----------------------------------------------------------
  "role.learner": "Learner",
  "role.parent": "Parent",
  "role.educator": "Educator",
  "role.institution": "Institution",

  // ---- App shell / top bar ---------------------------------------------
  "shell.home": "Home",
  "shell.dashboard": "Dashboard",
  "shell.searchCourses": "Search courses...",
  "shell.searchCoursesLabel": "Search courses",
  "shell.openNavigation": "Open navigation menu",
  "shell.closeNavigation": "Close navigation",
  "shell.expandSidebar": "Expand sidebar",
  "shell.collapseSidebar": "Collapse sidebar",
  "shell.primaryNavigation": "Primary Navigation",
  "shell.breadcrumb": "Breadcrumb",
  "shell.signedInAs": "Signed in as",
  "shell.guest": "Guest",
  "shell.profileMenu": "Profile menu",
  "shell.switchProfile": "Switch Profile",
  "shell.accountSetup": "Account Setup",

  // ---- Navigation labels ------------------------------------------------
  "nav.overview": "Overview",
  "nav.dashboard": "Dashboard",
  "nav.main": "Main",
  "nav.insights": "Insights",
  "nav.account": "Account",
  "nav.academicLearning": "Academic Learning",
  "nav.skillsInterests": "Skills & Interests",
  "nav.myProgramme": "My Programme",
  "nav.myAcademicCourses": "My Academic Courses",
  "nav.academicProgress": "Academic Progress",
  "nav.exploreCourses": "Explore Courses",
  "nav.myEnrollments": "My Enrollments",
  "nav.continueLearning": "Continue Learning",
  "nav.myProgress": "My Progress",
  "nav.achievements": "Achievements",
  "nav.certificates": "Certificates",
  "nav.myReviews": "My Reviews",
  "nav.notifications": "Notifications",
  "nav.myProfile": "My Profile",
  "nav.myCourses": "My Courses",
  "nav.createCourse": "Create Course",
  "nav.earningsAnalytics": "Earnings & Analytics",
  "nav.browseCourses": "Browse Courses",
  "nav.invitations": "Invitations",
  "nav.educators": "Educators",
  "nav.rolesPermissions": "Roles & Permissions",
  "nav.learners": "Learners",
  "nav.courseReview": "Course Review",
  "nav.applications": "Applications",
  "nav.academic": "Academic",
  "nav.calendar": "Calendar",
  "nav.reports": "Reports",

  // ---- Landing page -----------------------------------------------------
  "landing.nav.platform": "Platform",
  "landing.nav.programmes": "Programmes",
  "landing.nav.howItWorks": "How It Works",
  "landing.nav.forParents": "For Parents",
  "landing.nav.toggleMenu": "Toggle Menu",
  "landing.hero.badge": "One account. A complete learning journey.",
  "landing.hero.title": "Learning that grows with you.",
  "landing.hero.subtitle":
    "Explore academic learning and discover skills for your future — all in one place.",
  "landing.hero.exploreLearning": "Explore Learning",
  "landing.hero.haveAccount": "Already have an account?",
  "landing.hero.signIn": "Sign in",
  "landing.pillars.eyebrow": "Two Pillars, One Account",
  "landing.pillars.title": "School learning and life skills, side by side",
  "landing.pillars.academicDesc":
    "Structured learning organized by educational level — from early childhood through school and into higher, professional, and continuing education.",
  "landing.pillars.academicChip": "By level, not by age",
  "landing.pillars.seeHowItWorks": "See how it works",
  "landing.pillars.skillsDesc":
    "Practical courses by age stage — programming, science, arts, business, and more, created by educators and institutions and reviewed before publishing.",
  "landing.pillars.skillsChip": "By age stage, at your own pace",
  "landing.pillars.browseCourses": "Browse courses",
  "landing.pillars.footer":
    "Achievements and Progress connect both pillars — certificates for completed courses, and progress you and your parents can see.",
  "landing.academic.eyebrow": "Pillar 1 · Academic Learning",
  "landing.academic.title": "Learn by level, not by age",
  "landing.academic.body":
    "Academic Learning follows a clear path — Programme, Segment, Grade, Subject, Topic, Resource. You follow the level you are studying at, from early childhood into higher, professional, and continuing education.",
  "landing.academic.structureLabel": "Academic Learning structure",
  "landing.academic.step.programme": "Programme",
  "landing.academic.step.segment": "Segment",
  "landing.academic.step.grade": "Grade",
  "landing.academic.step.subject": "Subject",
  "landing.academic.step.topic": "Topic",
  "landing.academic.step.resource": "Resource",
  "landing.academic.noticeTitle":
    "Academic content enrollment is not available yet",
  "landing.academic.noticeBody":
    "The three programmes below describe what Academic Learning covers. You can already explore Skills & Interests courses today.",
  "landing.academic.noticeCta": "Browse Skills & Interests courses",
  "landing.academic.levelsTitle": "Educational levels covered",
  "landing.level.earlyChildhood": "Early Childhood",
  "landing.level.grades1to4": "Grades 1–4",
  "landing.level.grades5to8": "Grades 5–8",
  "landing.level.grades9to10": "Grades 9–10",
  "landing.level.grades11to12": "Grades 11–12",
  "landing.level.higher": "Higher Education",
  "landing.level.professional": "Professional Education",
  "landing.level.continuing": "Continuing Education",
  "landing.academic.levelsNote":
    "Levels are educational stages, not age groups. Higher, Professional, and Continuing Education are open to eligible users regardless of age.",
  "landing.skills.eyebrow": "Pillar 2 · Skills & Interests",
  "landing.skills.title": "Explore interests. Build real skills.",
  "landing.skills.body":
    "A marketplace of courses created by educators and institutions — programming, science, creative arts, communication, and practical skills. Every course is organized into modules and lessons, and reviewed before it is published.",
  "landing.skills.structureLabel": "Skills and Interests structure",
  "landing.skills.step.course": "Course",
  "landing.skills.step.module": "Module",
  "landing.skills.step.lesson": "Lesson",
  "landing.skills.step.materials": "Materials",
  "landing.skills.cta": "Explore Skills & Interests",
  "landing.skills.findStage": "Find your stage",
  "landing.stage.1": "Stage I",
  "landing.stage.2": "Stage II",
  "landing.stage.3": "Stage III",
  "landing.stage.4": "Stage IV",
  "landing.stage.ages1": "Ages 0–8",
  "landing.stage.ages2": "Ages 9–16",
  "landing.stage.ages3": "Ages 17–24",
  "landing.stage.ages4": "Ages 25 and above",
  "landing.programmes.eyebrow": "Three Programmes",
  "landing.programmes.title": "One journey, three programmes",
  "landing.programmes.subtitle":
    "Academic coverage follows educational level; skills coverage follows age.",
  "landing.programmes.academicByLevel": "Academic · by level",
  "landing.programmes.skillsByAge": "Skills · by age",
  "landing.programmes.kidsDesc":
    "Early learning and school readiness — reading, writing, mathematics, basic science, languages, shapes, patterns, and problem-solving. Children also explore drawing, music, puzzles, creativity, early reading, and basic digital interaction.",
  "landing.programmes.kidsAcademic": "Early Childhood and Grades 1–4",
  "landing.programmes.kidsSkills": "Stage I, ages 0–8",
  "landing.programmes.gammeDesc":
    "Middle and secondary learning across Grades 5–8 and Grades 9–10 — mathematics, science, languages, social studies, and ICT. Beyond school subjects: programming, science, astronomy, creative arts, communication, debate, and STEM activities.",
  "landing.programmes.gammeAcademic": "Grades 5–8 and Grades 9–10",
  "landing.programmes.gammeSkills": "Stage II, ages 9–16",
  "landing.programmes.gammeGDesc":
    "Advanced learning, exam preparation, higher education, and professional development — Grades 11–12, university-level subjects, research, and advanced study. Career-focused skills too: business, technology, management, leadership, AI, data science, and entrepreneurship.",
  "landing.programmes.gammeGAcademic":
    "Grades 11–12, Higher Education, Professional Education, and Continuing Education",
  "landing.programmes.gammeGSkills":
    "Stage III, ages 17–24, and Stage IV, ages 25 and above",
  "landing.how.eyebrow": "Simple To Start",
  "landing.how.title": "Start in four steps",
  "landing.how.subtitle": "One unified account carries you across both pillars.",
  "landing.how.step1Title": "Create your account",
  "landing.how.step1Text": "Sign up with your email address and a password.",
  "landing.how.step2Title": "Verify your email",
  "landing.how.step2Text":
    "Confirm it with the 6-digit code sent to your inbox.",
  "landing.how.step3Title": "Choose your profile",
  "landing.how.step3Text":
    "Learner, Parent, Educator, or Institution Representative — you can add more later.",
  "landing.how.step4Title": "Start exploring",
  "landing.how.step4Text":
    "Browse Skills & Interests courses today, and explore the Academic Learning programmes above.",
  "landing.roles.eyebrow": "Tailored For Everyone",
  "landing.roles.title": "One account, for every role",
  "landing.roles.subtitle":
    "Choose yours to start — you can add more profiles later.",
  "landing.roles.learnerDesc":
    "Follow academic learning and skills courses, track progress, and earn certificates.",
  "landing.roles.learnerCta": "Join as a Learner",
  "landing.roles.parentDesc":
    "Follow your child's learning activity, results, and achievements.",
  "landing.roles.parentCta": "Join as a Parent",
  "landing.roles.educatorDesc":
    "Create courses for the Skills & Interests marketplace and guide learners.",
  "landing.roles.educatorCta": "Join as an Educator",
  "landing.roles.institutionTitle": "Partner Institution",
  "landing.roles.institutionDesc":
    "Register your school or organization, invite educators, and review their courses.",
  "landing.roles.institutionCta": "Register an Institution",
  "landing.parents.eyebrow": "Parents & Progress",
  "landing.parents.title": "Stay connected to learning",
  "landing.parents.badge": "For Parents & Guardians",
  "landing.parents.heading": "See how your child is learning",
  "landing.parents.body":
    "Parents view the learning activity, results, and achievements of children linked to their account through the approved linking process. Learners generate a linking code from their profile, and parents enter it on their dashboard to see progress.",
  "landing.progress.badge": "Progress & Achievements",
  "landing.progress.heading": "Progress you can see",
  "landing.progress.body":
    "Learners review their activity, results, and achievements in one place — and parents see the same progress for linked children.",
  "landing.progress.certificatesLead": "Certificates are real today:",
  "landing.progress.certificatesText":
    "learners who complete a marketplace course receive a certificate.",
  "landing.progress.awardsLead": "Achievements, badges, and competitions",
  "landing.progress.awardsText":
    "recognize eligible accomplishments through approved awards.",
  "landing.progress.reviewed": "Content is reviewed before it is published.",
  "landing.languages.title": "Learning in the languages learners speak",
  "landing.languages.body":
    "AdadiNEXT is planned in five languages. English and Amharic are available today — choose your language above or in the app.",
  "landing.languages.english": "English",
  "landing.languages.amharic": "Amharic",
  "landing.languages.oromo": "Afaan Oromo",
  "landing.languages.tigrinya": "Tigrinya",
  "landing.languages.arabic": "Arabic",
  "landing.cta.eyebrow": "One Account · Two Pillars",
  "landing.cta.title": "Ready to start learning?",
  "landing.cta.body":
    "Explore Skills & Interests courses today and follow the Academic Learning programmes as they open.",
  "landing.cta.createAccount": "Create Your Account",
  "landing.footer.blurb":
    "Academic Learning and Skills & Interests in one account.",
  "landing.footer.copyright": "© {year} AdadiNEXT. All rights reserved.",
  "landing.footer.platform": "Platform",
  "landing.footer.explore": "Explore",
  "landing.footer.account": "Account",
  "landing.footer.twoPillars": "Two Pillars",
  "landing.footer.languages": "Languages",
  "landing.footer.adminConsole": "Admin Console",
  "landing.footer.tagline":
    "Empowering every learner to imagine, build, and excel.",
  "landing.footer.privacy": "Privacy Policy",
  "landing.footer.terms": "Terms of Service",
  "landing.footer.contact": "Contact Support",

  // ---- Auth screens -------------------------------------------------------
  "auth.emailAddress": "Email Address",
  "auth.emailAddressLabel": "Email address",
  "auth.phoneNumber": "Phone Number",
  "auth.phoneNumberLabel": "Phone number",
  "auth.optional": "(optional)",
  "auth.password": "Password",
  "auth.confirmPassword": "Confirm Password",
  "auth.confirmPasswordLabel": "Confirm password",
  "auth.showPassword": "Show password",
  "auth.hidePassword": "Hide password",
  "auth.showConfirmPassword": "Show confirm password",
  "auth.hideConfirmPassword": "Hide confirm password",
  "auth.welcomeBack": "Welcome Back!",
  "auth.createAnAccount": "Create an Account",
  "auth.createYourAccount": "Create Your Account",
  "auth.signInSubtitle": "Welcome Back , Please enter Your details.",
  "auth.signUpSubtitle":
    "Sign up to start your personalized learning journey.",
  "auth.createAccountSubtitle":
    "Enter your basic information to get started.",
  "auth.signupTab": "Signup",
  "auth.rememberMe": "Remember me",
  "auth.agreeLead": "I agree to the",
  "auth.agreeTerms": "Terms of Service",
  "auth.agreeAnd": "and",
  "auth.agreePrivacy": "Privacy Policy",
  "auth.signingIn": "Signing In...",
  "auth.creatingAccount": "Creating Account...",
  "auth.noAccount": "Don't have an account?",
  "auth.signUpLink": "Sign up",
  "auth.createStrongPassword": "Create a strong password",
  "auth.confirmYourPassword": "Confirm your password",
  "auth.passwordRuleLength": "8+ chars",
  "auth.passwordRuleCase": "Upper & lower",
  "auth.passwordRuleNumber": "1 number",
  "auth.passwordRuleSymbol": "1 symbol (!@#$)",
  "auth.disclaimer":
    "Log in to access your dashboard, follow your courses, and see your progress in one place.",
  "auth.heroTagline": "One Login. A world of Learning.",
  "auth.heroAcademic": "Academic Excellence.",
  "auth.heroSkills": "Skills and Interests.",
  "auth.heroEveryStage": "For every Stage of Life.",
  "auth.error.lockoutWait":
    "Too many failed login attempts. Please come back after 5 minutes.",
  "auth.error.emailPasswordRequired": "Email and password are required.",
  "auth.error.passwordsMismatch": "Passwords do not match.",
  "auth.error.agreeTerms":
    "Please agree to the Terms of Service and Privacy Policy.",
  "auth.error.createAccount":
    "Unable to create account. Please try again.",
  "auth.error.locked":
    "Too many failed login attempts. Account is locked. Please contact an administrator or wait for lockout cooldown.",
  "auth.error.invalidCredentials":
    "Invalid email or password. Please verify your credentials and try again.",
  "auth.error.createFailed": "Failed to create account. Please try again.",
  "auth.error.invalidCredentialsShort":
    "Invalid email or password. Please verify credentials.",
  "auth.error.serverUnreachable":
    "Can't connect to the server right now. Please check your connection and try again.",
  "auth.error.emailRequired": "Email address is required.",
  "auth.error.passwordRules":
    "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (e.g. Adadi@2026!).",
  "auth.error.emailRegistered":
    "This email address is already registered. Please sign in to your existing account or use a different email.",
  "auth.error.registerFailed": "Failed to register",
  "auth.step.account": "Account",
  "auth.step.verify": "Verify",
  "auth.step.profile": "Profile",
  "auth.step.dashboard": "Dashboard",
  "auth.verify.backToLogin": "Back to Login",
  "auth.verify.title": "Verify your email",
  "auth.verify.subtitle":
    "Please enter the 6-digit verification code sent to",
  "auth.verify.verifying": "Verifying...",
  "auth.verify.confirm": "Confirm",
  "auth.verify.noEmail": "Didn't receive email?",
  "auth.verify.resendIn": "You can resend code in {count}s",
  "auth.verify.resend": "Resend code",
  "auth.verify.checkInbox":
    "Check your inbox for the verification code.",
  "auth.verify.skip": "Skip verification for testing →",
  "auth.verify.footer":
    "AdadiNEXT Learning Platform • Empowering every learner to imagine, build, and become.",
  "auth.verify.freshCode":
    "Fresh verification code dispatched to your inbox.",
  "auth.verify.resent": "Verification code re-sent! Check your inbox.",
  "auth.verify.enterComplete":
    "Please enter the complete 6-digit verification code.",
  "auth.verify.success":
    "Email verified successfully! Taking you to profile setup...",
  "auth.verify.invalid":
    "Invalid verification code. Please check your email.",
  "setup.title": "Finish Account Setup",
  "setup.subtitleStep1":
    "Select the profile you will be registering as to personalize your learning experience.",
  "setup.subtitleStep2":
    "Complete your account setup by providing your proper biography info.",
  "setup.step1": "1. Select Profile",
  "setup.step2": "2. Profile Details",
  "setup.chooseType": "Choose Profile Type",
  "setup.chooseTypeSubtitle":
    "Select the role you will be registering as. You can add more profiles later.",
  "setup.student": "Student",
  "setup.studentDesc":
    "Explore lessons, track your progress, and earn certificates.",
  "setup.guardian": "Guardian",
  "setup.parentDesc":
    "Create your parent account, then link your learner with a code they generate.",
  "setup.instructor": "Instructor",
  "setup.educatorDesc":
    "Create courses, organize modules and lessons, and guide learners.",
  "setup.institutionRep": "Institution Representative",
  "setup.organization": "Organization",
  "setup.institutionDesc":
    "Register your institution, upload legal verification documents, and oversee staff.",
  "setup.nextStep": "Next Step",
  "setup.firstName": "First Name",
  "setup.lastName": "Last Name",
  "setup.firstNamePlaceholder": "e.g. Sarah",
  "setup.lastNamePlaceholder": "e.g. Parker",
  "setup.selectGradeLevel": "Select Grade Level",
  "setup.selectGradeLevelPlaceholder": "Select grade level",
  "setup.gradeOption": "Grade {n}",
  "setup.relationship": "Relationship to Learner",
  "setup.selectRelationship": "Select relationship",
  "setup.specialty": "Primary Teaching Specialty",
  "setup.selectSpecialty": "Select teaching specialty",
  "setup.repTitle": "Representative Title / Position",
  "setup.selectRepTitle": "Select title / position",
  "setup.uploadDocument": "Upload Document:",
  "setup.uploaded": "Uploaded",
  "setup.uploading": "Uploading...",
  "setup.changeFile": "Change File",
  "setup.browseDocument": "Browse {name}",
  "setup.selectCertificate":
    "Select your official certificate (PDF, PNG, JPG)",
  "setup.remove": "Remove",
  "setup.cityAddress": "City Address / Location",
  "setup.cityPlaceholder": "e.g. Addis Ababa, Ethiopia",
  "setup.postalCode": "Postal Code / School District",
  "setup.postalPlaceholder": "e.g. 1000",
  "setup.dateOfBirth": "Date of Birth:",
  "setup.topicsInterests": "Topics & Interests:",
  "setup.changeRole": "Change Role",
  "setup.savingProfile": "Saving Profile...",
  "setup.continueInstitution": "Continue to Institution Setup",
  "setup.createAccount": "Create Account",
  "setup.cert.priorGrade": "Prior Grade Completion Certificate",
  "setup.cert.kindergarten":
    "Kindergarten / Early Childhood Certificate",
  "setup.cert.grade": "Grade {n} Certificate",
  "setup.cert.prerequisite": "{grade} Prerequisite Certificate",
  "setup.interest.mathematics": "Mathematics",
  "setup.interest.science": "Science",
  "setup.interest.technology": "Technology",
  "setup.interest.reading": "Reading",
  "setup.interest.arts": "Arts",
  "setup.interest.sports": "Sports",
  "setup.interest.history": "History",
  "setup.interest.coding": "Coding",
  "setup.relation.mother": "Mother",
  "setup.relation.father": "Father",
  "setup.relation.guardian": "Guardian",
  "setup.relation.elderSibling": "Elder Sibling / Mentor",
  "setup.subject.mathematics": "Mathematics",
  "setup.subject.naturalScience": "Natural Science",
  "setup.subject.englishLiterature": "English & Literature",
  "setup.subject.computerScience": "Computer Science & ICT",
  "setup.subject.socialStudies": "Social Studies",
  "setup.subject.artDesign": "Art & Design",
  "setup.title.principal": "Principal / Head of Institution",
  "setup.title.director": "School Director / President",
  "setup.title.dean": "Academic Dean / Administrator",
  "setup.title.registrar": "Registrar / Official Representative",
  "setup.title.board": "Executive Board Member",
  "setup.title.managingDirector": "Managing Director / Officer",
  "setup.error.chooseProfile": "Please choose a profile to continue.",
  "setup.error.firstName": "Please enter your first name.",
  "setup.error.lastName": "Please enter your last name.",
  "setup.error.gradeLevel": "Please select your grade level.",
  "setup.error.relationship":
    "Please select your relationship to the learner.",
  "setup.error.specialty":
    "Please select your primary teaching specialty.",
  "setup.error.dob": "Please enter your date of birth.",
  "setup.error.dobComplete": "Please complete your date of birth.",
  "setup.error.dobValid": "Please enter a valid date of birth.",
  "setup.error.city": "Please enter your city address / location.",
  "setup.error.repTitle":
    "Please select your representative title / position.",
  "setup.error.uploadDoc":
    "Please upload your {name} for administrator verification.",
  "setup.error.uploadFailed": "Failed to upload document.",
  "setup.error.repProfile": "Failed to ensure representative profile",
  "setup.error.repProfileCreate":
    "Failed to create representative profile on server.",
  "setup.error.saveProfile":
    "Failed to save your profile. Please try again.",
  "setup.error.finishSetup": "Failed to finish setup.",
  "setup.success.personalSaved":
    "Personal profile saved! Proceeding to institution setup...",
  "setup.success.studentCreated":
    "Student profile created! Certificate submitted for administrator review.",
  "setup.success.accountReady":
    "Account successfully set up! Directing to your dashboard...",

  // ---- Enrollment status --------------------------------------------------
  "status.all": "All",
  "status.active": "Active",
  "status.completed": "Completed",
  "status.withdrawn": "Withdrawn",
  "status.inProgress": "In progress",

  // ---- Educator: enrolled learners (workstream A) -------------------------
  "students.title": "Enrolled Learners",
  "students.loading": "Loading enrolled learners",
  "students.loadErrorTitle": "Could not load enrolled learners",
  "students.emptyTitle": "No learners enrolled yet",
  "students.emptyStatusTitle": "No learners with this status",
  "students.emptyBody":
    "When learners enroll in this course, they will appear here with their progress.",
  "students.emptyStatusBody":
    "Try a different status filter to see the rest of the roster.",
  "students.enrolledOn": "Enrolled {date}",
  "students.completedOn": "Completed {date}",
  "students.progressLabel": "{name} progress",
  "students.statLabel": "Learners",
  "students.statCaption": "Active & completed enrollments",

  // ---- Learner: My Progress -------------------------------------------------
  "progress.subtitle":
    "How far you have come in each course you are enrolled in.",
  "progress.loading": "Loading your progress",
  "progress.loadError": "Failed to load your progress",
  "progress.emptyTitle": "No progress to show yet",
  "progress.emptyBody":
    "Enroll in a course and your lesson-by-lesson progress will appear here.",
  "progress.overall": "Overall",
  "progress.lessonsOf": "{done} of {total} lessons",
  "progress.courses": "courses",
  "progress.lessonsDone": "Lessons done",
  "progress.ofTotal": "of {total} total",
  "progress.lessonsCompleted": "{done} of {total} lessons completed",
  "progress.noLessons": "No lessons in this course yet",
  "progress.viewCertificate": "View certificate",

  // ---- Learner: Achievements --------------------------------------------------
  "achievements.subtitle":
    "Courses you have completed and certificates you have earned.",
  "achievements.loading": "Loading achievements",
  "achievements.loadError": "Failed to load achievements",
  "achievements.emptyTitle": "No achievements yet",
  "achievements.emptyBody":
    "Complete a course and it will appear here, along with its certificate once issued.",
  "achievements.coursesCompleted": "Courses completed",
  "achievements.certificatesEarned": "Certificates earned",
  "achievements.completedCourses": "Completed courses",
  "achievements.lessonsCount": "{count} lessons",
  "achievements.certificateIssued":
    "Certificate {number} · issued {date}",
  "achievements.certificateNotIssued": "Certificate not issued yet.",

  // ---- Learner: Certificate card ------------------------------------------------
  "certificate.title": "Certificate of Completion",
  "certificate.awardedTo": "This certificate is awarded to",
  "certificate.forCompleting": "for successfully completing the course",
  "certificate.platform": "AdadiNEXT Learning Platform",
  "certificate.issuedOn": "Issued on {date}",
  "certificate.number": "Certificate No.",

  // ---- Learner: My Reviews ------------------------------------------------------
  "reviews.subtitle":
    "Reviews you have written for courses you enrolled in. You can edit them here.",
  "reviews.loading": "Loading your reviews",
  "reviews.loadError": "Failed to load your reviews",
  "reviews.emptyTitle": "No reviews yet",
  "reviews.emptyBody":
    "When you review a course you are enrolled in, it will appear here so you can update it later.",
  "reviews.reviewedOn": "Reviewed {date}",
  "reviews.editedOn": "Edited {date}",
  "reviews.edit": "Edit",
  "reviews.yourRating": "Your rating",
  "reviews.titleLabel": "Title",
  "reviews.titlePlaceholder": "Sum up your experience",
  "reviews.reviewLabel": "Review",
  "reviews.commentPlaceholder":
    "What did you learn? What could be better?",
  "reviews.save": "Save review",
  "reviews.saving": "Saving…",
  "reviews.saved": "Review saved.",
  "reviews.saveError": "Failed to save your review",
  "reviews.chooseRating": "Choose a rating between 1 and 5 stars.",
  "reviews.starsLabel": "{rating} out of 5 stars",
  "reviews.starLabel": "{value} star",

  // ---- Notifications ---------------------------------------------------------------
  "notifications.count": "{total} notifications",
  "notifications.countOne": "1 notification",
  "notifications.unreadCount": "· {unread} unread",
  "notifications.subtitle": "Updates about your courses and account.",
  "notifications.markAllRead": "Mark all as read",
  "notifications.loading": "Loading notifications",
  "notifications.loadError": "Failed to load notifications",
  "notifications.emptyTitle": "No notifications yet",
  "notifications.emptyBody":
    "When something happens with your courses or account, it will appear here.",
  "notifications.loadMore": "Load more notifications",
  "notifications.markReadError": "Failed to mark as read",
  "notifications.markAllError": "Failed to mark all as read",
  "notifications.unreadLabel":
    "{title} (unread, activate to mark as read)",
  "notifications.viewAll": "View all notifications",
  "notifications.newCount": "{count} new",
  "notifications.bellEmpty": "No notifications yet.",
  "notifications.justNow": "Just now",
  "notifications.recent": "Recent",
  "notifications.minutesAgo": "{count}m ago",
  "notifications.hoursAgo": "{count}h ago",
  "notifications.daysAgo": "{count}d ago",

  // ---- Learner profile ---------------------------------------------------------------
  "profile.subtitle": "Your account and learner details",
  "profile.backToOverview": "Back to Overview",
  "profile.loadErrorTitle": "Could not load your profile",
  "profile.loadError": "Failed to load profile",
  "profile.email": "Email",
  "profile.emailVerified": "Email verified",
  "profile.yes": "Yes",
  "profile.no": "No",
  "profile.gradeLevel": "Grade level",
  "profile.notSet": "Not set",
  "profile.gradeVerification": "Grade verification",
  "profile.profilesOnAccount": "Profiles on this account",
  "profile.none": "None",
  "profile.memberSince": "Member since",
  "profile.verification.pending": "pending",
  "profile.verification.approved": "approved",
  "profile.verification.rejected": "rejected",
  "profile.institutionRep": "Institution representative",
  "profile.editTitle": "Edit profile",
  "profile.editSubtitle":
    "Your name and grade level. Email and date of birth cannot be changed here.",
  "profile.firstName": "First name",
  "profile.lastName": "Last name",
  "profile.gradePlaceholder": "e.g. Grade 10",
  "profile.gradeNote":
    "Changing your grade level resets grade verification to pending.",
  "profile.saveChanges": "Save changes",
  "profile.saving": "Saving…",
  "profile.emptyFields":
    "First name, last name and grade level must not be empty.",
  "profile.saved": "Profile saved.",
  "profile.savedGradeChanged":
    "Profile saved. Your grade level changed, so grade verification is pending again.",
  "profile.saveError": "Failed to save your profile",
  "profile.noLearnerProfile":
    "No learner profile exists on this account yet, so there is nothing to edit here.",

  // ---- Parent linking ---------------------------------------------------------------
  "parentLink.learnerTitle": "Parents & guardians",
  "parentLink.learnerSubtitle":
    "Generate a linking code and share it with your parent or guardian. They enter it on their Parent Dashboard to see your course progress. At most two parents can be linked.",
  "parentLink.generate": "Generate linking code",
  "parentLink.regenerate": "Generate a new code",
  "parentLink.generating": "Generating…",
  "parentLink.generateError": "Could not generate a linking code. Please try again.",
  "parentLink.codeLabel": "Your linking code",
  "parentLink.copy": "Copy code",
  "parentLink.copied": "Copied",
  "parentLink.copyFailed": "Copy failed — please copy the code manually.",
  "parentLink.expiryNote":
    "This code expires on {date}, can be used only once, and stops working if you generate a new one. Share it only with your parent or guardian.",
  "parentLink.maxParentsNote":
    "Two parents are already linked, which is the maximum. Remove a link below before generating a new code.",
  "parentLink.linkedParents": "Linked parents",
  "parentLink.noLinkedParents": "No parents linked yet.",
  "parentLink.parentFallback": "Parent",
  "parentLink.linkedOn": "Linked {date}",
  "parentLink.unlink": "Remove link",
  "parentLink.unlinking": "Removing…",
  "parentLink.unlinkConfirmTitle": "Remove this link?",
  "parentLink.unlinkParentConfirmBody":
    "This parent will no longer be able to see your course progress.",
  "parentLink.unlinkChildConfirmBody":
    "You will no longer be able to see this learner's course progress.",
  "parentLink.unlinkConfirm": "Yes, remove link",
  "parentLink.unlinkError": "Could not remove the link. Please try again.",
  "parentLink.loadParentsError": "Could not load your linked parents.",
  "parentLink.relation.other": "Other",
  "parentLink.dashTitle": "Parent Dashboard",
  "parentLink.dashSubtitle":
    "Course progress for your linked learners, read-only.",
  "parentLink.enterCodeTitle": "Link a learner",
  "parentLink.enterCodeBody":
    "Ask your learner to generate a linking code from their profile page (Parents & guardians), then enter it here. Codes expire after 24 hours and can be used only once.",
  "parentLink.codeInputLabel": "Linking code",
  "parentLink.codePlaceholder": "e.g. ABCD-EFGH",
  "parentLink.linkButton": "Link learner",
  "parentLink.linking": "Linking…",
  "parentLink.codeRequired": "Please enter the linking code.",
  "parentLink.linkSuccess": "{name} is now linked to your account.",
  "parentLink.error.invalid":
    "That code is not valid. Please check it and try again.",
  "parentLink.error.expired":
    "That code has expired. Please ask your learner to generate a new one.",
  "parentLink.error.used":
    "That code has already been used. Please ask your learner to generate a new one.",
  "parentLink.error.alreadyLinked": "You are already linked to this learner.",
  "parentLink.error.maxParents":
    "This learner already has two parents linked, which is the maximum.",
  "parentLink.error.selfLink": "You cannot link to your own learner profile.",
  "parentLink.error.rateLimited":
    "Too many attempts. Please wait a while before trying again.",
  "parentLink.error.noParentProfile":
    "No parent profile exists on this account yet. Please finish account setup as a parent first.",
  "parentLink.error.generic": "Could not link the learner. Please try again.",
  "parentLink.childrenTitle": "Linked learners",
  "parentLink.emptyTitle": "No linked learners yet",
  "parentLink.emptyBody":
    "Enter a linking code above to link your learner. Your learner generates the code from their profile page, under Parents & guardians.",
  "parentLink.loadChildrenError": "Could not load your linked learners.",
  "parentLink.noCourses": "No course enrollments yet.",
  "parentLink.completedCount": "{count} completed",
  "parentLink.certificatesCount": "{count} certificates",
  "parentLink.progressPercent": "{percent}% complete",
  "parentLink.certificate": "Certificate {number}",
  "parentLink.status.active": "In progress",
  "parentLink.status.completed": "Completed",
  "parentLink.status.withdrawn": "Withdrawn",
  "parentLink.status.cancelled": "Cancelled",
  "parentLink.status.refunded": "Refunded",
} as const;

export type TranslationKey = keyof typeof en;
