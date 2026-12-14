import { apiRequest } from "@/lib/api";

import type {
  Course,
  CourseListResponse,
  CourseFilters,
  CourseReviewHistory,
  CreateCourseRequest,
  UpdateCourseRequest,
  CreateModuleRequest,
  UpdateModuleRequest,
  CreateLessonRequest,
  UpdateLessonRequest,
  CourseModule,
  Lesson,
  Enrollment,
  CourseStudent,
  EnrollmentProgressSummary,
  UserCourseReview,
  LessonProgress,
  CourseCertificate,
  CourseReview,
  CreateReviewRequest,
  UpdateReviewRequest,
  CourseMaterial,
  LessonMaterial,
  CreateMaterialRequest,
  CourseEntitlement,
  CourseVersion,
} from "@/types/course";

export const courseService = {
  // -------- Courses --------

  async listCourses(filters?: CourseFilters): Promise<CourseListResponse> {
    const params = new URLSearchParams();

    if (filters?.status) params.set("status", filters.status);
    if (filters?.institution_id) {
      params.set("institution_id", filters.institution_id);
    }
    if (filters?.category_id) {
      params.set("category_id", filters.category_id);
    }
    if (filters?.educator_id) {
      params.set("educator_id", filters.educator_id);
    }
    if (filters?.search) params.set("search", filters.search);
    if (filters?.access_type) params.set("access_type", filters.access_type);
    if (filters?.skills_stage) {
      params.set("skills_stage", filters.skills_stage);
    }
    if (filters?.provider_type) {
      params.set("provider_type", filters.provider_type);
    }
    if (filters?.page) params.set("page", String(filters.page));
    if (filters?.limit) params.set("limit", String(filters.limit));

    const query = params.toString() ? `?${params.toString()}` : "";

    const res = await apiRequest<CourseListResponse>(`/courses${query}`, {
      method: "GET",
    });

    return res.data!;
  },

  async getCourse(courseId: string, options?: { authToken?: string }): Promise<Course> {
    // authToken override: the preview page retries with the dedicated
    // platform-admin token when the regular user token is not admitted
    // (e.g. an admin who is also signed in as a learner). apiRequest only
    // sets Authorization when the caller did not provide one.
    const res = await apiRequest<Course>(`/courses/${courseId}`, {
      method: "GET",
      ...(options?.authToken
        ? { headers: { Authorization: `Bearer ${options.authToken}` } }
        : {}),
    });

    return res.data!;
  },

  async createCourse(payload: CreateCourseRequest): Promise<Course> {
    const res = await apiRequest<Course>("/courses", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return res.data!;
  },

  async updateCourse(
    courseId: string,
    payload: UpdateCourseRequest,
  ): Promise<Course> {
    const res = await apiRequest<Course>(`/courses/${courseId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    return res.data!;
  },

  async publishCourse(courseId: string): Promise<Course> {
    const res = await apiRequest<Course>(`/courses/${courseId}/publish`, {
      method: "POST",
    });

    return res.data!;
  },

  async archiveCourse(courseId: string): Promise<void> {
    await apiRequest<null>(`/courses/${courseId}/archive`, {
      method: "POST",
    });
  },

  async deleteCourse(courseId: string): Promise<void> {
    await apiRequest<null>(`/courses/${courseId}`, {
      method: "DELETE",
    });
  },

  // -------- Object-storage uploads (P2) --------

  async uploadCourseMaterialFile(
    courseId: string,
    file: File,
  ): Promise<CourseMaterial> {
    const form = new FormData();
    form.append("file", file);
    const res = await apiRequest<CourseMaterial>(
      `/courses/${courseId}/materials/upload`,
      { method: "POST", body: form },
    );
    return res.data!;
  },

  async uploadLessonMaterialFile(
    courseId: string,
    moduleId: string,
    lessonId: string,
    file: File,
  ): Promise<LessonMaterial> {
    const form = new FormData();
    form.append("file", file);
    const res = await apiRequest<LessonMaterial>(
      `/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/materials/upload`,
      { method: "POST", body: form },
    );
    return res.data!;
  },

  async uploadCourseCover(courseId: string, file: File): Promise<Course> {
    const form = new FormData();
    form.append("file", file);
    const res = await apiRequest<Course>(`/courses/${courseId}/cover`, {
      method: "POST",
      body: form,
    });
    return res.data!;
  },

  // -------- Course versions (P3) --------

  async listCourseVersions(courseId: string): Promise<CourseVersion[]> {
    const res = await apiRequest<CourseVersion[]>(
      `/courses/${courseId}/versions`,
      { method: "GET" },
    );
    return res.data!;
  },

  async createNewDraftVersion(courseId: string): Promise<CourseVersion> {
    const res = await apiRequest<CourseVersion>(
      `/courses/${courseId}/versions`,
      { method: "POST" },
    );
    return res.data!;
  },

  // -------- Enrollment withdrawal (P4) --------

  async withdrawEnrollment(enrollmentId: string): Promise<Enrollment> {
    const res = await apiRequest<Enrollment>(
      `/enrollments/${enrollmentId}/withdraw`,
      { method: "POST" },
    );
    return res.data!;
  },

  async withdrawCourse(courseId: string): Promise<Course> {
    const res = await apiRequest<Course>(`/courses/${courseId}/withdraw`, {
      method: "POST",
    });

    return res.data!;
  },

  async getCourseReviewHistory(courseId: string): Promise<CourseReviewHistory[]> {
    const res = await apiRequest<CourseReviewHistory[]>(
      `/courses/${courseId}/review-history`,
      { method: "GET" },
    );

    return res.data!;
  },

  // -------- Review workflow (educator) --------

  async submitCourseForReview(courseId: string): Promise<Course> {
    const res = await apiRequest<Course>(`/courses/${courseId}/submit-review`, {
      method: "POST",
    });

    return res.data!;
  },

  async submitCourseForInstitutionReview(courseId: string): Promise<Course> {
    const res = await apiRequest<Course>(`/courses/${courseId}/submit-institution-review`, {
      method: "POST",
    });

    return res.data!;
  },

  // -------- Review workflow (admin) --------

  async listPendingReviewCourses(params?: { page?: number; limit?: number }): Promise<{ courses: Course[]; total: number; offset: number; limit: number }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.set("page", String(params.page));
    if (params?.limit) queryParams.set("limit", String(params.limit));
    const query = queryParams.toString() ? `?${queryParams.toString()}` : "";

    const res = await apiRequest<{ courses: Course[]; total: number; offset: number; limit: number }>(
      `/admin/courses/pending-review${query}`,
      { method: "GET" }
    );

    return res.data!;
  },

  async approveCourse(courseId: string): Promise<Course> {
    const res = await apiRequest<Course>(`/admin/courses/${courseId}/approve`, {
      method: "POST",
    });

    return res.data!;
  },

  async requestCourseRevisions(courseId: string, feedback: string): Promise<Course> {
    const res = await apiRequest<Course>(`/admin/courses/${courseId}/request-revisions`, {
      method: "POST",
      body: JSON.stringify({ feedback }),
    });

    return res.data!;
  },

  async rejectCourse(courseId: string, reason: string): Promise<Course> {
    const res = await apiRequest<Course>(`/admin/courses/${courseId}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });

    return res.data!;
  },

  // -------- Review workflow (institution) --------

  async listInstitutionPendingReviewCourses(
    institutionId: string,
    params?: { page?: number; limit?: number }
  ): Promise<{ courses: Course[]; total: number; offset: number; limit: number }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.set("page", String(params.page));
    if (params?.limit) queryParams.set("limit", String(params.limit));
    const query = queryParams.toString() ? `?${queryParams.toString()}` : "";

    const res = await apiRequest<{ courses: Course[]; total: number; offset: number; limit: number }>(
      `/institutions/${institutionId}/courses/pending-review${query}`,
      { method: "GET" }
    );

    return res.data!;
  },

  async approveCourseByInstitution(institutionId: string, courseId: string): Promise<Course> {
    const res = await apiRequest<Course>(`/institutions/${institutionId}/courses/${courseId}/approve`, {
      method: "POST",
    });

    return res.data!;
  },

  async requestCourseRevisionsByInstitution(
    institutionId: string,
    courseId: string,
    feedback: string
  ): Promise<Course> {
    const res = await apiRequest<Course>(`/institutions/${institutionId}/courses/${courseId}/request-revisions`, {
      method: "POST",
      body: JSON.stringify({ feedback }),
    });

    return res.data!;
  },

  async rejectCourseByInstitution(institutionId: string, courseId: string, reason: string): Promise<Course> {
    const res = await apiRequest<Course>(`/institutions/${institutionId}/courses/${courseId}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });

    return res.data!;
  },

  // -------- Modules --------

  async createModule(
    courseId: string,
    payload: CreateModuleRequest,
  ): Promise<CourseModule> {
    const res = await apiRequest<CourseModule>(`/courses/${courseId}/modules`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return res.data!;
  },

  async updateModule(
    courseId: string,
    moduleId: string,
    payload: UpdateModuleRequest,
  ): Promise<CourseModule> {
    const res = await apiRequest<CourseModule>(
      `/courses/${courseId}/modules/${moduleId}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    );

    return res.data!;
  },

  async deleteModule(courseId: string, moduleId: string): Promise<void> {
    await apiRequest<null>(`/courses/${courseId}/modules/${moduleId}`, {
      method: "DELETE",
    });
  },

  // -------- Lessons --------

  async createLesson(
    courseId: string,
    moduleId: string,
    payload: CreateLessonRequest,
  ): Promise<Lesson> {
    const res = await apiRequest<Lesson>(
      `/courses/${courseId}/modules/${moduleId}/lessons`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );

    return res.data!;
  },

  async updateLesson(
    courseId: string,
    moduleId: string,
    lessonId: string,
    payload: UpdateLessonRequest,
  ): Promise<Lesson> {
    const res = await apiRequest<Lesson>(
      `/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    );

    return res.data!;
  },

  async deleteLesson(
    courseId: string,
    moduleId: string,
    lessonId: string,
  ): Promise<void> {
    await apiRequest<null>(
      `/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`,
      { method: "DELETE" },
    );
  },

  async getLesson(
    courseId: string,
    moduleId: string,
    lessonId: string,
    enrollmentId?: string,
  ): Promise<Lesson> {
    const params = new URLSearchParams();

    if (enrollmentId) {
      params.set("enrollment_id", enrollmentId);
    }

    const query = params.toString() ? `?${params.toString()}` : "";

    const res = await apiRequest<Lesson>(
      `/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}${query}`,
      { method: "GET" },
    );

    return res.data!;
  },

  // -------- Public course reviews --------

  async listCourseReviews(courseId: string): Promise<CourseReview[]> {
    const res = await apiRequest<CourseReview[]>(
      `/courses/${courseId}/reviews`,
      { method: "GET" },
    );

    return res.data!;
  },

  // -------- Course materials --------

  async listCourseMaterials(courseId: string): Promise<CourseMaterial[]> {
    const res = await apiRequest<CourseMaterial[]>(
      `/courses/${courseId}/materials`,
      { method: "GET" },
    );

    return res.data!;
  },

  // -------- Course modules --------

  async listCourseModules(courseId: string): Promise<CourseModule[]> {
    const res = await apiRequest<CourseModule[]>(
      `/courses/${courseId}/modules`,
      { method: "GET" },
    );

    return res.data!;
  },

  // -------- Module lessons --------

  async listLessons(courseId: string, moduleId: string): Promise<Lesson[]> {
    const res = await apiRequest<Lesson[]>(
      `/courses/${courseId}/modules/${moduleId}/lessons`,
      { method: "GET" },
    );

    return res.data!;
  },

  // -------- Enrollments --------

  async enrollInCourse(courseId: string): Promise<Enrollment> {
    const res = await apiRequest<Enrollment>(`/courses/${courseId}/enroll`, {
      method: "POST",
    });

    return res.data!;
  },

  async listEnrollments(): Promise<Enrollment[]> {
    const res = await apiRequest<Enrollment[]>("/enrollments", {
      method: "GET",
    });

    return res.data!;
  },

  async getEnrollment(enrollmentId: string): Promise<Enrollment> {
    const res = await apiRequest<Enrollment>(`/enrollments/${enrollmentId}`, {
      method: "GET",
    });

    return res.data!;
  },

  /**
   * Enrolled learners of a course (course owner / institution
   * representative only; the backend enforces this and returns 403 for
   * anyone else). Name, status, enrolled date and progress percent —
   * no email or phone is exposed.
   */
  async listCourseStudents(courseId: string): Promise<CourseStudent[]> {
    const res = await apiRequest<CourseStudent[]>(
      `/courses/${courseId}/students`,
      { method: "GET" },
    );

    return res.data!;
  },

  /**
   * The signed-in learner's enrollments with course titles and lesson
   * counts (My Progress page), newest enrollment first.
   */
  async listEnrollmentProgress(): Promise<EnrollmentProgressSummary[]> {
    const res = await apiRequest<EnrollmentProgressSummary[]>(
      "/enrollments/progress",
      { method: "GET" },
    );

    return res.data!;
  },

  /**
   * The signed-in learner's own course reviews with course titles,
   * newest first (My Reviews page).
   */
  async listMyReviews(): Promise<UserCourseReview[]> {
    const res = await apiRequest<UserCourseReview[]>("/courses/my-reviews", {
      method: "GET",
    });

    return res.data!;
  },

  // -------- Lesson progress --------

  async updateLessonProgress(
    enrollmentId: string,
    lessonId: string,
    completed: boolean,
  ): Promise<LessonProgress> {
    const res = await apiRequest<LessonProgress>(
      `/enrollments/${enrollmentId}/lessons/${lessonId}/progress`,
      {
        method: "POST",
        body: JSON.stringify({ completed }),
      },
    );

    return res.data!;
  },

  async getLessonProgress(
    enrollmentId: string,
    lessonId: string,
  ): Promise<LessonProgress> {
    const res = await apiRequest<LessonProgress>(
      `/enrollments/${enrollmentId}/lessons/${lessonId}/progress`,
      { method: "GET" },
    );

    return res.data!;
  },

  // -------- Certificates --------

  async issueCertificate(enrollmentId: string): Promise<CourseCertificate> {
    const res = await apiRequest<CourseCertificate>(
      `/enrollments/${enrollmentId}/certificate`,
      { method: "POST" },
    );

    return res.data!;
  },

  async getCertificate(enrollmentId: string): Promise<CourseCertificate> {
    const res = await apiRequest<CourseCertificate>(
      `/enrollments/${enrollmentId}/certificate`,
      { method: "GET" },
    );

    return res.data!;
  },

  // -------- Reviews --------

  async createReview(
    courseId: string,
    payload: CreateReviewRequest,
  ): Promise<CourseReview> {
    const res = await apiRequest<CourseReview>(`/courses/${courseId}/reviews`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    return res.data!;
  },

  async updateReview(
    reviewId: string,
    payload: UpdateReviewRequest,
  ): Promise<CourseReview> {
    const res = await apiRequest<CourseReview>(`/courses/reviews/${reviewId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    return res.data!;
  },

  // -------- Course-level materials --------

  async createCourseMaterial(
    courseId: string,
    payload: CreateMaterialRequest,
  ): Promise<CourseMaterial> {
    const res = await apiRequest<CourseMaterial>(
      `/courses/${courseId}/materials`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );

    return res.data!;
  },

  async deleteCourseMaterial(
    courseId: string,
    materialId: string,
  ): Promise<void> {
    await apiRequest<null>(`/courses/${courseId}/materials/${materialId}`, {
      method: "DELETE",
    });
  },

  // -------- Category list --------

  async listCategories(
    courseId: string,
  ): Promise<{ id: string; name: string }[]> {
    const res = await apiRequest<{ id: string; name: string }[]>(
      `/courses/${courseId}/categories`,
      { method: "GET" },
    );

    return res.data!;
  },

  async listAllCategories(): Promise<{ id: string; name: string }[]> {
    const res = await apiRequest<{ id: string; name: string }[]>(
      `/courses/categories`,
      { method: "GET" },
    );

    return res.data!;
  },

  // -------- Lesson materials --------

  async listLessonMaterials(
    courseId: string,
    moduleId: string,
    lessonId: string,
  ): Promise<LessonMaterial[]> {
    const res = await apiRequest<LessonMaterial[]>(
      `/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/materials`,
      { method: "GET" },
    );

    return res.data!;
  },

  async createLessonMaterial(
    courseId: string,
    moduleId: string,
    lessonId: string,
    payload: CreateMaterialRequest,
  ): Promise<LessonMaterial> {
    const res = await apiRequest<LessonMaterial>(
      `/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/materials`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );

    return res.data!;
  },

  async deleteLessonMaterial(
    courseId: string,
    moduleId: string,
    lessonId: string,
    materialId: string,
  ): Promise<void> {
    await apiRequest<null>(
      `/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/materials/${materialId}`,
      { method: "DELETE" },
    );
  },

  // -------- Course Entitlements (Admin) --------

  async grantEntitlement(courseId: string, learnerId: string): Promise<CourseEntitlement> {
    const res = await apiRequest<CourseEntitlement>(`/admin/courses/${courseId}/entitlements`, {
      method: "POST",
      body: JSON.stringify({ learner_id: learnerId }),
    });

    return res.data!;
  },

  async revokeEntitlement(courseId: string, learnerId: string): Promise<void> {
    await apiRequest<null>(`/admin/courses/${courseId}/entitlements/${learnerId}`, {
      method: "DELETE",
    });
  },

  async listEntitlements(
    courseId: string,
    params?: { page?: number; limit?: number },
  ): Promise<{ entitlements: CourseEntitlement[]; total: number; offset: number; limit: number }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.set("page", String(params.page));
    if (params?.limit) queryParams.set("limit", String(params.limit));
    const query = queryParams.toString() ? `?${queryParams.toString()}` : "";

    const res = await apiRequest<{ entitlements: CourseEntitlement[]; total: number; offset: number; limit: number }>(
      `/admin/courses/${courseId}/entitlements${query}`,
      { method: "GET" }
    );

    return res.data!;
  },

  async getEntitlement(courseId: string, learnerId: string): Promise<CourseEntitlement> {
    const res = await apiRequest<CourseEntitlement>(`/admin/courses/${courseId}/entitlements/${learnerId}`, {
      method: "GET",
    });

    return res.data!;
  },

  // -------- Lesson context helpers --------

  async getLessonWithContext(
    courseId: string,
    lessonId: string,
    enrollmentId?: string,
  ): Promise<{
    lesson: Lesson;
    module: CourseModule;
    course: Course;
    prevLessonId: string | null;
    nextLessonId: string | null;
  }> {
    const modules = await this.listCourseModules(courseId);
    let targetModule: CourseModule | null = null;
    let targetLesson: Lesson | null = null;
    let prevLessonId: string | null = null;
    let nextLessonId: string | null = null;
    let found = false;

    for (const mod of modules) {
      const lessons = await this.listLessons(courseId, mod.id);
      const lessonIndex = lessons.findIndex((l) => l.id === lessonId);
      if (lessonIndex !== -1) {
        targetModule = mod;
        targetLesson = lessons[lessonIndex];
        found = true;
        // Get prev/next lesson
        if (lessonIndex > 0) {
          prevLessonId = lessons[lessonIndex - 1].id;
        }
        if (lessonIndex < lessons.length - 1) {
          nextLessonId = lessons[lessonIndex + 1].id;
        } else {
          // Check next module
          const moduleIndex = modules.findIndex((m) => m.id === mod.id);
          if (moduleIndex < modules.length - 1) {
            const nextModuleLessons = await this.listLessons(courseId, modules[moduleIndex + 1].id);
            if (nextModuleLessons.length > 0) {
              nextLessonId = nextModuleLessons[0].id;
            }
          }
        }
        break;
      }
    }

    if (!found || !targetLesson || !targetModule) {
      throw new Error("Lesson not found");
    }

    const course = await this.getCourse(courseId);

    // If enrollmentId provided, fetch full lesson content with auth
    if (enrollmentId) {
      const fullLesson = await this.getLesson(courseId, targetModule.id, lessonId, enrollmentId);
      return {
        lesson: fullLesson,
        module: targetModule,
        course,
        prevLessonId,
        nextLessonId,
      };
    }

    return {
      lesson: targetLesson,
      module: targetModule,
      course,
      prevLessonId,
      nextLessonId,
    };
  },

  async getCourseProgress(enrollmentId: string): Promise<{
    enrollment: Enrollment;
    completedLessonIds: string[];
    totalLessons: number;
    completedLessons: number;
    percentage: number;
  }> {
    const enrollment = await this.getEnrollment(enrollmentId);
    const modules = await this.listCourseModules(enrollment.course_id);
    const completedLessonIds: string[] = [];
    let totalLessons = 0;

    for (const mod of modules) {
      const lessons = await this.listLessons(enrollment.course_id, mod.id);
      totalLessons += lessons.length;
      for (const lesson of lessons) {
        try {
          const progress = await this.getLessonProgress(enrollmentId, lesson.id);
          if (progress.is_completed) {
            completedLessonIds.push(lesson.id);
          }
        } catch {
          // Lesson not completed, continue
        }
      }
    }

    return {
      enrollment,
      completedLessonIds,
      totalLessons,
      completedLessons: completedLessonIds.length,
      percentage: totalLessons > 0 ? Math.round((completedLessonIds.length / totalLessons) * 100) : 0,
    };
  },
};

export type CourseService = typeof courseService;
