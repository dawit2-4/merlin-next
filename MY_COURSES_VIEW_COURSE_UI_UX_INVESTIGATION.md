# My Courses & View Course Pages - UI/UX Investigation & Design Plan

**Investigation Date:** 2026-11-17  
**Scope:** UI/UX improvements for educator My Courses page and public View Course page  
**Status:** Investigation & Design Planning - No implementation yet  

---

## 1. Exact Files Responsible for Each Page

### 1.1 My Courses Page (Educator)

| File | Purpose |
|------|---------|
| `src/app/educator/courses/page.tsx` | **Main page component** - Fetches educator's courses, renders header, stats, tabs, CourseCard grid |
| `src/features/course/components/CourseCard.tsx` | **Course card component** - Two variants: `default` (grid) and `compact` (list), shows title, description, status, price, level, educator, manage button |
| `src/features/course/components/EmptyState.tsx` | Empty state for no courses |
| `src/constants/routes.ts` | Route definitions (EDUCATOR_COURSES, EDUCATOR_COURSE_CREATE, etc.) |
| `src/features/course/services/courseService.ts` | API calls (listCourses with educator_id filter) |

**Component Hierarchy:**
```
EducatorCoursesPage (page.tsx)
├── Header (h1 + Create Course button)
├── Stats Row (Total Courses count)
├── Tabs (All Courses only - no filtering yet)
├── Error State
├── EmptyState (if no courses)
└── CourseCard Grid (variant="default", showManageButton=true)
```

### 1.2 View Course Page (Public Course Detail)

| File | Purpose |
|------|---------|
| `src/app/courses/[id]/page.tsx` | **Main page component** - Fetches course, modules+lessons, reviews, materials; renders hero, CTA, tabs, curriculum, reviews |
| `src/features/course/components/CourseCard.tsx` | Not directly used here (used in public courses listing) |
| `src/features/course/components/CertificateView.tsx` | Contains `MaterialList` component (lines 182-239) |
| `src/features/course/components/EmptyState.tsx` | Empty state for no modules |
| `src/features/course/components/ReviewList.tsx` | Review display (ReviewItem + ReviewList) |
| `src/features/course/components/ReviewList.tsx` | ReviewForm for authenticated students |
| `src/features/course/services/courseService.ts` | API calls (getCourse, listCourseModules, listLessons, listCourseReviews, listCourseMaterials) |
| `src/constants/routes.ts` | Route definitions (COURSE_DETAIL, COURSE_ENROLL, STUDENT_LESSON, etc.) |

**Component Hierarchy:**
```
CourseDetailPage (page.tsx)
├── Hero Banner (bg-slate-900, Unsplash image, status/level badges, title, description, metadata)
├── CTA Section (Login / Enroll / Continue Learning - role-based)
├── Tabs (Course / Modules & Lessons / Reviews)
├── Grid Layout (lg:grid-cols-3)
│   ├── Left (lg:col-span-2)
│   │   ├── About This Course (description + short_description)
│   │   └── Course Materials (MaterialList)
│   └── Right (lg:col-span-1)
│       └── Course Details Card (Lessons count, Reviews count, Materials count)
├── Modules & Lessons Section (expandable curriculum)
├── Reviews Section (ReviewList + ReviewForm for students)
```

---

## 2. Current UI Structure & Weaknesses

### 2.1 My Courses Page Weaknesses

| Area | Current State | Weakness |
|------|---------------|----------|
| **Page Heading** | Simple h1 + subtitle | No visual hierarchy, no course count in heading, no quick actions beyond "Create Course" |
| **Stats Row** | Only "Total Courses" (1 stat) | Missing: Published, Draft, Archived counts; Students enrolled; Revenue |
| **Tabs/Filtering** | Single "All Courses" tab (non-functional button) | No status filtering (Draft/Published/Archived), no search, no sort |
| **Course Cards** | Default variant with BookOpen placeholder icon | **No thumbnails/images**, static placeholder; status badge only for draft; hardcoded "0.0 (0 reviews)"; educator shows as "Educator" (not actual name) |
| **Information Hierarchy** | Title → Description → Meta (rating, price, educator) | Description truncated at 2 lines; no visibility of modules/lessons count; no last updated date |
| **Actions** | Manage button + View Course button | No quick actions: Edit, Duplicate, Archive, Delete, View Analytics |
| **Empty State** | Basic EmptyState with book icon | Could show onboarding steps, templates, or sample course |
| **Loading State** | Simple pulse animation | No skeleton cards matching card structure |
| **Error State** | Inline red banner | No retry button |
| **Responsive** | Grid: 1 col → 2 col (md) → 3 col (xl) | No list view option; compact variant exists but not used |

### 2.2 View Course Page Weaknesses

| Area | Current State | Weakness |
|------|---------------|----------|
| **Hero Section** | Static Unsplash image, slate-900 bg | **No course thumbnail/image**; hardcoded stock photo; no video preview; status badge shows raw status string |
| **Course Metadata** | Educator label (static "Educator"), lessons count, materials count | **No educator name/avatar**, no institution, no category, no level display in hero, no price display (free/paid) |
| **About Section** | Description + optional short_description in slate box | No structured "What you'll learn", "Requirements", "Target audience" sections |
| **Course Details Sidebar** | 3 stat cards (Lessons, Reviews, Materials) | Missing: Duration, Level, Category, Language, Certificate availability, Last updated |
| **Curriculum** | Expandable modules with lesson list | **Not truly expandable** (always open); no progress indication for enrolled students; no lesson type icons (video, reading, quiz); preview badge only; no locked state for non-enrolled |
| **Materials** | MaterialList (title, file_type, file_size, Open link) | No file type icons; no preview; download vs. open unclear; file_size in MB with 2 decimals (verbose) |
| **Reviews** | ReviewList + ReviewForm | No aggregate rating breakdown (5-star histogram); no sorting/filtering; review form always visible at bottom |
| **Enrollment CTA** | Role-based buttons (Login / Enroll / Continue) | No price display for paid courses; no "Free" badge; Continue Learning doesn't show progress |
| **Student vs Educator** | Same page for both | **Educators see student-facing page** - no "Manage Course" or "Edit" quick links; no analytics preview |
| **Dark Mode** | Uses slate-900 hero, white cards | Hero image opacity may not work well in dark; some hardcoded colors |
| **Accessibility** | Basic semantic HTML | Missing: aria-labels on tabs, keyboard navigation for curriculum, proper heading hierarchy |

---

## 3. Available Course Data & Missing Data

### 3.1 Course Type (from `src/types/course.ts`)

```typescript
export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  short_description?: string;
  category_id?: string;
  institution_id: string;
  educator_id: string;
  price?: number;
  currency: string;
  status: CourseStatus; // "draft" | "published" | "archived"
  level: CourseLevel;   // "beginner" | "intermediate" | "advanced"
  created_at: string;
  updated_at: string;
}
```

### 3.2 Available via API (courseService)

| Data | Endpoint | Available on My Courses | Available on View Course |
|------|----------|------------------------|--------------------------|
| Course list (filtered by educator) | `GET /courses?educator_id=...` | ✅ | N/A |
| Single course | `GET /courses/:id` | N/A | ✅ |
| Course modules | `GET /courses/:id/modules` | N/A | ✅ |
| Module lessons | `GET /courses/:id/modules/:moduleId/lessons` | N/A | ✅ |
| Course reviews | `GET /courses/:id/reviews` | N/A | ✅ |
| Course materials | `GET /courses/:id/materials` | N/A | ✅ |
| Course categories | `GET /courses/categories` | ❌ (only in create/edit) | ❌ |

### 3.3 Missing Data (Not in API Response)

| Missing Data | Needed For | Source |
|--------------|------------|--------|
| **Course thumbnail/image URL** | Hero, Course cards | Not in model - would need new field |
| **Educator name & avatar** | Course cards, View course hero | User model (not joined in course query) |
| **Institution name/logo** | View course hero, Course cards | Institution model (not joined) |
| **Category name** | View course meta, Filtering | Category model (not joined) |
| **Enrollment count** | My Courses stats, View course meta | Requires enrollment aggregation |
| **Total students** | My Courses stats | Requires enrollment aggregation |
| **Revenue/earnings** | My Courses stats | Requires payment integration |
| **Course duration (total)** | View course meta | Calculated from lessons.duration_min |
| **Completion rate** | My Courses stats | Requires progress aggregation |
| **Last activity date** | My Courses sorting | Not tracked |
| **Video preview URL** | Hero video preview | Not in model |
| **Learning objectives** | View course "What you'll learn" | Not in model |
| **Requirements/Prerequisites** | View course meta | Not in model |
| **Certificate availability** | View course meta | Not in model (certificate issued per enrollment) |

### 3.4 Data Available in Lesson Model

```typescript
export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  content?: string;
  video_url?: string;
  duration_min: number;
  order_index: number;
  is_preview: boolean;
  created_at: string;
  updated_at: string;
}
```

---

## 4. Proposed Redesign

### 4.1 My Courses Page Redesign

#### 4.1.1 Page Structure

```
┌─────────────────────────────────────────────────────────────────┐
│ HEADER                                                            │
│ ┌─────────────────────────┐  ┌───────────────────────────────┐  │
│ │ My Courses (12)         │  │ [Search] [Filter ▼] [Sort ▼]  │  │
│ │ Manage your courses...  │  │              [+ Create Course] │  │
│ └─────────────────────────┘  └───────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────┤
│ STATS BAR (4 cards)                                              │
│ [Total: 12] [Published: 8] [Draft: 3] [Archived: 1]             │
├─────────────────────────────────────────────────────────────────┤
│ TABS: [All] [Published] [Draft] [Archived]                       │
├─────────────────────────────────────────────────────────────────┤
│ COURSE GRID / LIST (toggleable)                                  │
│ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐                 │
│ │ [Thumb]     │ │ [Thumb]     │ │ [Thumb]     │                 │
│ │ Title       │ │ Title       │ │ Title       │                 │
│ │ Desc...     │ │ Desc...     │ │ Desc...     │                 │
│ ├─────────────┤ ├─────────────┤ ├─────────────┤                 │
│ │ 📦 5 mods   │ │ 📦 3 mods   │ │ 📦 8 mods   │                 │
│ │ 👥 120 std  │ │ 👥 45 std   │ │ 👥 230 std  │                 │
│ │ 💰 $2,400   │ │ 🆓 Free     │ │ 💰 $4,800   │                 │
│ ├─────────────┤ ├─────────────┤ ├─────────────┤                 │
│ │ ● Published │ │ ○ Draft     │ │ ● Published │                 │
│ │ Updated 3d  │ │ Updated 1h  │ │ Updated 1w  │                 │
│ └─────────────┘ └─────────────┘ └─────────────┘                 │
└─────────────────────────────────────────────────────────────────┘
```

#### 4.1.2 Enhanced Course Card (Default Variant)

```tsx
<article className="group bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all overflow-hidden">
  {/* Thumbnail */}
  <div className="relative h-48 bg-slate-100 overflow-hidden">
    {course.thumbnail_url ? (
      <Image src={course.thumbnail_url} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
    ) : (
      <div className="absolute inset-0 flex items-center justify-center text-slate-400">
        <BookOpen className="w-10 h-10" />
      </div>
    )}
    {/* Status Badge - top-left */}
    <StatusBadge status={course.status} />
    {/* Level Badge - top-right */}
    <LevelBadge level={course.level} />
  </div>

  <div className="p-5">
    {/* Title + Category */}
    <div className="flex items-start justify-between gap-2 mb-2">
      <h3 className="text-base font-bold text-slate-900 leading-snug line-clamp-1">
        {course.title}
      </h3>
      {course.category_name && (
        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700">
          {course.category_name}
        </span>
      )}
    </div>

    {/* Description */}
    <p className="text-sm text-slate-500 mb-3 line-clamp-2">
      {course.short_description || course.description}
    </p>

    {/* Meta Row: Modules, Students, Duration */}
    <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
      <span className="flex items-center gap-1">
        <BookOpen className="w-3 h-3" /> {course.modules_count} modules
      </span>
      <span className="flex items-center gap-1">
        <Users className="w-3 h-3" /> {course.students_count} students
      </span>
      <span className="flex items-center gap-1">
        <Clock className="w-3 h-3" /> {course.total_duration}h
      </span>
    </div>

    {/* Bottom Row: Status, Price, Educator, Updated */}
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <StatusBadge status={course.status} size="sm" />
        <span className="text-xs font-semibold text-slate-900">
          {course.price && course.price > 0 ? `${course.currency} ${course.price}` : "Free"}
        </span>
      </div>
      <div className="flex items-center gap-1.5 text-xs text-slate-400">
        <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-[10px] font-bold">
          {course.educator_initials}
        </span>
        <span className="hidden sm:inline">{course.educator_name}</span>
      </div>
    </div>

    {/* Updated date */}
    <p className="mt-2 text-[10px] text-slate-400">
      Updated {formatDistanceToNow(course.updated_at)}
    </p>
  </div>

  {/* Actions Footer */}
  <div className="border-t border-slate-100 p-4 bg-slate-50/50 flex items-center justify-between gap-2">
    <DropdownMenu>
      <DropdownTrigger asChild>
        <button className="text-xs font-medium text-slate-600 hover:text-[#FF6000] flex items-center gap-1">
          <MoreHorizontal className="w-3.5 h-3.5" />
        </button>
      </DropdownTrigger>
      <DropdownContent>
        <DropdownItem asChild>
          <Link href={ROUTES.EDUCATOR_COURSE_MANAGE(course.id)}>Manage Course</Link>
        </DropdownItem>
        <DropdownItem asChild>
          <Link href={ROUTES.EDUCATOR_COURSE_EDIT(course.id)}>Edit Details</Link>
        </DropdownItem>
        <DropdownItem onClick={handleDuplicate}>Duplicate</DropdownItem>
        <DropdownItem onClick={handleArchive} className="text-amber-600">Archive</DropdownItem>
        <DropdownItem onClick={handleDelete} className="text-red-600">Delete</DropdownItem>
      </DropdownContent>
    </DropdownMenu>

    <Link
      href={ROUTES.COURSE_DETAIL(course.id)}
      className="flex-1 py-2 rounded-xl bg-[#FF6000] hover:bg-[#E85500] text-white text-xs font-bold text-center transition-all shadow-md shadow-orange-500/20"
    >
      {course.status === "published" ? "View Course" : "Preview"}
    </Link>
  </div>
</article>
```

#### 4.1.3 Compact Variant (List View)

```tsx
<article className="group bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all">
  <Link href={ROUTES.COURSE_DETAIL(course.id)} className="flex items-center gap-4 p-4">
    {/* Thumbnail - smaller */}
    <div className="w-20 h-20 rounded-xl bg-slate-100 flex-shrink-0 overflow-hidden relative">
      {course.thumbnail_url ? (
        <Image src={course.thumbnail_url} fill className="object-cover" />
      ) : (
        <BookOpen className="w-7 h-7 text-slate-400 mx-auto my-auto" />
      )}
      <StatusBadge status={course.status} size="xs" className="absolute top-1 left-1" />
    </div>

    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">{course.title}</h3>
        <span className="text-xs font-semibold text-slate-900 whitespace-nowrap">
          {course.price && course.price > 0 ? `${course.currency} ${course.price}` : "Free"}
        </span>
      </div>
      <p className="text-xs text-slate-500 mt-0.5 truncate">
        {course.short_description || course.description.slice(0, 100)}
      </p>
      <div className="mt-2 flex items-center gap-3 text-[10px] text-slate-400">
        <span className="flex items-center gap-1"><BookOpen className="w-2.5 h-2.5" />{course.modules_count} mods</span>
        <span className="flex items-center gap-1"><Users className="w-2.5 h-2.5" />{course.students_count} std</span>
        <span className="flex items-center gap-1"><Clock className="w-2.5 h-2.5" />{course.total_duration}h</span>
      </div>
    </div>

    <div className="flex flex-col items-end gap-1.5 px-2">
      <StatusBadge status={course.status} size="sm" />
      <button className="text-xs font-bold text-[#FF6000] hover:text-[#E85500] flex items-center gap-1">
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  </Link>
</article>
```

#### 4.1.4 New Components Needed

| Component | Purpose |
|-----------|---------|
| `StatusBadge` | Consistent status display (Published=green, Draft=yellow, Archived=red) |
| `LevelBadge` | Level display (Beginner/Intermediate/Advanced) |
| `CourseStatsBar` | 4-stat row above course grid |
| `CourseFilters` (enhanced) | Search + Status filter + Sort dropdown |
| `CourseCardSkeleton` | Loading skeleton matching card structure |
| `ThumbnailFallback` | Generated placeholder based on course title/category |

---

### 4.2 View Course Page Redesign

#### 4.2.1 Page Structure

```
┌─────────────────────────────────────────────────────────────────┐
│ HERO SECTION                                                      │
│ ┌─────────────────────────────────────────────────────────────┐  │
│ │ [Course Thumbnail]  │  Course Title                          │  │
│ │ (16:9, responsive)  │  [Status][Level][Category]             │  │
│ │                     │  Short Description                     │  │
│ │                     │  ┌─────────────────────────────────┐   │  │
│ │                     │  │ Educator Avatar  Educator Name  │   │  │
│ │                     │  │ Institution Logo  Institution   │   │  │
│ │                     │  └─────────────────────────────────┘   │  │
│ │                     │  [Price/Free] [Duration] [Students]   │   │
│ │                     │  [CTA: Enroll / Continue / Preview]   │   │
│ └─────────────────────────────────────────────────────────────┘  │
├─────────────────────────────────────────────────────────────────┤
│ STICKY TABS: [Overview] [Curriculum] [Materials] [Reviews] [Instructor] │
├─────────────────────────────────────────────────────────────────┤
│ CONTENT AREA (Grid: lg:3fr lg:1fr)                               │
│ ┌──────────────────────────┐  ┌──────────────────────────────┐  │
│ │ OVERVIEW TAB              │  │ SIDEBAR                       │  │
│ │ ├─ What You'll Learn      │  │ ├─ Course Details Card       │  │
│ │ ├─ Requirements           │  │ │  • Level, Language         │  │
│ │ ├─ Description            │  │ │  • Duration, Lessons       │  │
│ │ ├─ Target Audience        │  │ │  • Certificate: Yes/No     │  │
│ │ └─ Full Description       │  │ │  • Last Updated            │  │
│ │                           │  │ ├─ Price Card (Free/$XX)     │  │
│ │ CURRICULUM TAB            │  │ │  [Enroll / Continue]       │  │
│ │ ├─ Module 1 ▼ (expandable)│  │ ├─ Instructor Card           │  │
│ │ │  • Lesson 1 (15m) 🎬    │  │ │  • Avatar, Name, Bio       │  │
│ │ │  • Lesson 2 (10m) 📖    │  │ │  • Courses count           │  │
│ │ │  • Lesson 3 (20m) 🔒    │  │ │  • Students count          │  │
│ │ ├─ Module 2 ▼             │  │ └─ Institution Card          │  │
│ │ │  • Lesson 4 (12m) 🎬    │  │    • Logo, Name, Link        │  │
│ │ │  ...                    │  └──────────────────────────────┘  │
│ │ [Expand All] [Collapse All]│                                    │
│ │                           │                                    │
│ │ MATERIALS TAB             │                                    │
│ │ ├─ Category 1             │                                    │
│ │ │  • Material 1 (PDF) ↓   │                                    │
│ │ │  • Material 2 (Video) ▶ │                                    │
│ │ ├─ Category 2             │                                    │
│ └──────────────────────────┘                                    │
└─────────────────────────────────────────────────────────────────┘
```

#### 4.2.2 Key Improvements

**Hero Section:**
- Use course thumbnail (new field needed) or generated placeholder
- Show educator avatar + name + institution
- Display price prominently (Free badge or price)
- Show duration, student count, rating
- CTA adapts: Not logged in → Login; Student not enrolled → Enroll; Enrolled → Continue Learning (with progress %); Educator → Manage Course

**Curriculum (Expandable):**
- Modules collapse/expand (default: first module expanded)
- Lesson type icons: 🎬 Video, 📖 Reading, 📝 Quiz, 📎 Material
- Preview lessons marked with "Preview" badge (accessible without enrollment)
- Locked lessons for non-enrolled (show title + lock icon)
- Progress indicators for enrolled students (checkmark for completed)
- "Expand All" / "Collapse All" buttons

**Materials Tab:**
- Group by type or module
- File type icons with color coding
- Preview for images/PDFs (inline modal)
- Download button with file size
- Inline video/audio players

**Sidebar (Sticky on scroll):**
- Course Details: Level, Language, Duration, Lessons, Certificate, Last Updated
- Price Card: Large Free/Price, Enroll/Continue button
- Instructor: Avatar, Name, Short Bio, Courses count, Students count
- Institution: Logo, Name, Link to institution page

**Reviews Tab:**
- Aggregate rating with star histogram
- Sort: Most Recent, Highest, Lowest, Most Helpful
- Pagination/infinite scroll
- ReviewForm only for enrolled students who haven't reviewed

---

## 5. Exact Files That Would Need Modification

### 5.1 My Courses Page

| File | Changes Required |
|------|------------------|
| `src/app/educator/courses/page.tsx` | **Major rewrite**: Add stats fetching, search/filter/sort state, view mode toggle, enhanced error/loading/empty states |
| `src/features/course/components/CourseCard.tsx` | **Major rewrite**: Add thumbnail, modules/students/duration meta, educator name/avatar, dropdown menu actions, compact variant improvements |
| `src/features/course/services/courseService.ts` | **Add**: `listEducatorCourses` with stats (modules_count, students_count, total_duration, educator_name, category_name, thumbnail_url) |
| `src/features/course/components/index.ts` | Export new components: `StatusBadge`, `LevelBadge`, `CourseStatsBar`, `CourseCardSkeleton` |
| `src/features/course/components/StatusBadge.tsx` | **New file** |
| `src/features/course/components/LevelBadge.tsx` | **New file** |
| `src/features/course/components/CourseStatsBar.tsx` | **New file** |
| `src/features/course/components/CourseCardSkeleton.tsx` | **New file** |
| `src/features/course/components/CourseFilters.tsx` | **Enhance**: Add sort dropdown, improve status filter UX |
| `src/constants/routes.ts` | No changes (routes exist) |

### 5.2 View Course Page

| File | Changes Required |
|------|------------------|
| `src/app/courses/[id]/page.tsx` | **Major rewrite**: Hero with thumbnail, sticky tabs, expandable curriculum, materials tab, sticky sidebar, educator/institution info |
| `src/features/course/components/CertificateView.tsx` | **Extract** `MaterialList` to own file, enhance with file type icons, preview, download |
| `src/features/course/components/MaterialList.tsx` | **New file** (extracted + enhanced) |
| `src/features/course/components/CourseCurriculum.tsx` | **New file**: Expandable modules/lessons with progress |
| `src/features/course/components/CourseHero.tsx` | **New file**: Hero section with thumbnail, meta, CTA |
| `src/features/course/components/CourseSidebar.tsx` | **New file**: Sticky sidebar with details, price, instructor, institution |
| `src/features/course/components/CourseTabs.tsx` | **New file**: Sticky tab navigation |
| `src/features/course/components/ReviewList.tsx` | **Enhance**: Aggregate rating, sorting, pagination |
| `src/features/course/services/courseService.ts` | **Add**: `getCourseWithDetails` (course + modules + lessons + reviews + materials + educator + institution + category), or enhance existing calls to include joins |
| `src/features/course/components/index.ts` | Export new components |
| `src/types/course.ts` | **Extend**: Add optional fields to Course type (thumbnail_url, educator_name, educator_avatar, institution_name, institution_logo, category_name, modules_count, students_count, total_duration, rating_avg, rating_count) |

### 5.3 Shared/Utility

| File | Changes Required |
|------|------------------|
| `src/utils/cn.ts` | No changes (utility exists) |
| `src/utils/format.ts` | **New file**: `formatDistanceToNow`, `formatDuration`, `formatNumber`, `formatPrice` |

---

## 6. Routing & Permission Issues

### 6.1 Current Routing (from `src/constants/routes.ts`)

```typescript
// Educator routes
EDUCATOR_COURSES: "/educator/courses"
EDUCATOR_COURSE_CREATE: "/educator/courses/create"
EDUCATOR_COURSE_MANAGE: (courseId) => `/educator/courses/${courseId}/manage`
EDUCATOR_COURSE_EDIT: (id) => `/educator/courses/${id}/edit`

// Public routes
COURSES: "/courses"
COURSE_DETAIL: (id) => `/courses/${id}`
COURSE_ENROLL: (id) => `/courses/${id}/enroll`

// Student routes
STUDENT_ENROLLMENTS: "/student/enrollments"
STUDENT_LESSON: (enrollmentId, lessonId) => `/student/enrollments/${enrollmentId}/lessons/${lessonId}`
```

### 6.2 Permission Model (Current)

| Page | Access Control |
|------|----------------|
| `/educator/courses` | `RequireEducator` (redirects to dashboard if not educator) |
| `/educator/courses/[id]/manage` | `RequireEducator` + ownership check (backend) |
| `/courses/[id]` | Public (published only), Authenticated (draft if owner/enrolled) |
| `/courses/[id]/enroll` | Authenticated student only |

### 6.3 Issues to Address

| Issue | Impact | Resolution |
|-------|--------|------------|
| **Educator sees student View Course page** | No quick access to Manage/Edit from course view | Add "Manage Course" link in hero for educators (check `course.educator_id === user.id`) |
| **No thumbnail field in Course model** | Hero and cards show placeholder | Backend: Add `thumbnail_url` to Course model; Frontend: Handle missing gracefully |
| **Educator name not in course API** | Cards show "Educator" | Backend: Join user table in course queries; Frontend: Use `educator_name` field |
| **Student count not available** | Can't show enrollment stats | Backend: Add `students_count` to course list response (aggregated) |
| **Module/lesson counts not in list** | Can't show in cards | Backend: Add `modules_count`, `lessons_count` to course list response |
| **Duration not aggregated** | Can't show total course duration | Backend: Add `total_duration_min` (sum of lesson durations) |
| **Category not in course list** | Can't filter by category | Backend: Join category in course queries |
| **Reviews not paginated** | Performance issue for popular courses | Backend: Add pagination to reviews endpoint |

### 6.4 Dark Mode Considerations

- All new components must use `dark:` variants for:
  - Backgrounds: `dark:bg-slate-800`, `dark:bg-slate-900`
  - Borders: `dark:border-slate-700`, `dark:border-slate-600`
  - Text: `dark:text-slate-100`, `dark:text-slate-300`, `dark:text-slate-400`
  - Hero: Ensure image overlay works in dark (`dark:opacity-40`)
  - Status badges: Use semantic colors that work in both modes
  - Focus rings: `focus:ring-[#FF6000]/50` works in both

---

## 7. Implementation Priority

### Phase 1: My Courses Page (Week 1-2)
1. Add backend fields to course list response (modules_count, students_count, total_duration, educator_name, category_name, thumbnail_url)
2. Create `StatusBadge`, `LevelBadge`, `CourseStatsBar`, `CourseCardSkeleton`
3. Rewrite `CourseCard` with thumbnail, enhanced meta, dropdown actions
4. Rewrite `EducatorCoursesPage` with stats bar, filters, search, view toggle
5. Add loading/error/empty states

### Phase 2: View Course Page - Core (Week 2-3)
1. Add backend joins for educator, institution, category, aggregated stats
2. Create `CourseHero`, `CourseTabs`, `CourseSidebar`, `CourseCurriculum`
3. Extract and enhance `MaterialList` with file type icons, preview
4. Rewrite `CourseDetailPage` with new structure
5. Add sticky tabs, expandable curriculum, sidebar

### Phase 3: View Course Page - Polish (Week 3-4)
1. Enhance `ReviewList` with aggregate rating, sorting
2. Add dark mode polish
3. Accessibility improvements (ARIA, keyboard nav)
4. Responsive testing
5. Educator-specific hero actions (Manage/Edit links)

---

## 8. Design System Compliance Checklist

- [ ] Primary orange: `#FF6000` for primary actions, links, active states
- [ ] Hover orange: `#E85500` for hover states
- [ ] Orange accent backgrounds: `bg-[#FF6000]/10`, `bg-orange-50`
- [ ] Font: Plus Jakarta Sans (body), Outfit (headings)
- [ ] Border radius: `rounded-xl` (cards), `rounded-2xl` (sections), `rounded-3xl` (hero)
- [ ] Shadows: `shadow-sm` (cards), `shadow-md` (hover), `shadow-lg` (modals), `shadow-button` (CTA)
- [ ] Spacing: 4px base unit, consistent padding (p-4, p-5, p-6, p-8)
- [ ] Dark mode: All components tested with `html.dark`
- [ ] Transitions: `transition-all`, `transition-colors`, `duration-200`
- [ ] Focus states: `focus:ring-2 focus:ring-[#FF6000]/50 focus:border-[#FF6000]`

---

## 9. Open Questions for Review

1. **Thumbnail support**: Should we add `thumbnail_url` to Course model now, or use generated placeholders initially?
2. **Backend aggregation**: How many additional fields can we add to course list response without performance impact?
3. **Curriculum expandable**: Default to first module expanded or all collapsed?
4. **Materials preview**: Inline modal or new tab for PDF/images?
5. **Educator on View Course**: Show "Manage Course" button in hero or keep separate?
6. **Review aggregate**: Calculate on backend or frontend?
7. **Search/filter**: Client-side only or server-side for My Courses?

---

*End of Investigation & Design Plan*