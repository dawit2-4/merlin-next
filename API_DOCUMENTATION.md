# AdadiNEXT Backend API Documentation

**Base URL:** `http://localhost:8080/api/v1`  
**Authentication:** Bearer JWT Token (`Authorization: Bearer <token>`)  
**Content-Type:** `application/json` (unless multipart/form-data for file uploads)  
**Response Format:** Standardized envelope with `success`, `message`, `data`, `error`

---

## Table of Contents

1. [Health](#health)
2. [Authentication](#authentication)
3. [Admin](#admin)
4. [Institutions](#institutions)
5. [Courses](#courses)
6. [Enrollments](#enrollments)
7. [Notifications](#notifications)
8. [Error Codes](#error-codes)

---

## Health

### GET /health
**Health Check** - Get system status and database connection health

| | |
|---|---|
| **Auth** | None |
| **Response** | 200 OK |

**Response:**
```json
{
  "success": true,
  "message": "Service is healthy",
  "data": {
    "status": "healthy",
    "database": "connected",
    "version": "1.0.0"
  }
}
```

---

## Authentication

All auth endpoints are under `/auth` unless noted.

### POST /auth/register
**Register a new user**

| | |
|---|---|
| **Auth** | None |
| **Body** | `email` (string, required), `password` (string, required, min 8 chars, 1 upper, 1 lower, 1 digit, 1 special), `phone_number` (string, optional) |
| **Response** | 201 Created |

### POST /auth/login
**Login user**

| | |
|---|---|
| **Auth** | None |
| **Body** | `email` (string, required), `password` (string, required) |
| **Response** | 200 OK |

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": { ... },
    "access_token": "eyJ...",
    "token_type": "Bearer",
    "expires_in": 3600
  }
}
```

### GET /auth/lockout-status
**Check account lockout status**

| | |
|---|---|
| **Auth** | None |
| **Query** | `email` (string, optional) |
| **Response** | 200 OK |

### POST /auth/verify-email
**Verify user email with code or token**

| | |
|---|---|
| **Auth** | None |
| **Body** | `email` (string, required), `code` (string, required) |
| **Response** | 200 OK |

### GET /auth/verify-email
**Verify email via link redirect** (redirects to frontend)

| | |
|---|---|
| **Auth** | None |
| **Query** | `email` (string, optional) |
| **Response** | 307 Redirect |

### POST /auth/resend-verification
**Resend email verification**

| | |
|---|---|
| **Auth** | None |
| **Body** | `email` (string, required) |
| **Response** | 200 OK |

### GET /auth/users/:id
**Get user by ID with profiles**

| | |
|---|---|
| **Auth** | None |
| **Path** | `id` (UUID, required) |
| **Response** | 200 OK |

### POST /auth/upload / POST /uploads
**Upload document** (PDF, PNG, JPG, JPEG, WEBP, DOC, DOCX - max 10MB)

| | |
|---|---|
| **Auth** | None |
| **Content-Type** | multipart/form-data |
| **Form Field** | `file` (file, required) |
| **Response** | 200 OK |

---

### Profiles

#### POST /auth/profiles/learner/:userId
**Create learner profile**

| | |
|---|---|
| **Auth** | None |
| **Path** | `userId` (UUID, required) |
| **Body** | `first_name` (string, req), `last_name` (string, req), `date_of_birth` (string, req, YYYY-MM-DD), `grade_level` (string, req), `verification_document_url` (string, opt), `verification_document_name` (string, opt), `verification_document_type` (string, opt) |
| **Response** | 201 Created |

#### POST /auth/profiles/educator/:userId
**Create educator profile**

| | |
|---|---|
| **Auth** | None |
| **Path** | `userId` (UUID, required) |
| **Body** | `display_name` (string, req), `headline` (string, opt), `bio` (string, opt), `qualification_summary` (string, opt), `years_of_experience` (integer, opt, min 0) |
| **Response** | 201 Created |

#### POST /auth/profiles/parent/:userId
**Create parent profile**

| | |
|---|---|
| **Auth** | None |
| **Path** | `userId` (UUID, required) |
| **Body** | (empty) |
| **Response** | 201 Created |

#### POST /auth/profiles/institution-representative/:user_id
**Create institution representative profile**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `user_id` (UUID, optional - must match authenticated user) |
| **Body** | (empty) |
| **Response** | 201 Created |

#### POST /auth/profiles/link-parent
**Link parent to learner** (max 2 parents per learner)

| | |
|---|---|
| **Auth** | None |
| **Body** | `learner_profile_id` (UUID, req), `parent_profile_id` (UUID, req), `relationship_type` (string, opt) |
| **Response** | 200 OK |

---

### Institution Representative Profiles (Alternative Routes)

#### POST /institution-representative-profiles
**Create institution representative profile**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Body** | (empty) |
| **Response** | 201 Created |

#### GET /institution-representative-profiles/me
**Get my institution representative profile**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Response** | 200 OK |

#### GET /institution-representative-profiles
**Get my institution representative profile** (alias)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Response** | 200 OK |

---

## Admin

All admin endpoints require **BearerAuth + Admin role**.

### GET /admin/me
**Verify administrator session**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Response** | 200 OK |

### GET /admin/stats
**Platform operations statistics**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Response** | 200 OK |

**Response:**
```json
{
  "success": true,
  "data": {
    "total_users": 100,
    "active_students": 50,
    "educator_profiles": 20,
    "verified_educators": 15,
    "verified_students": 40,
    "parent_profiles": 10,
    "multi_profile_users": 5,
    "locked_accounts": 2,
    "pending_student_verifications": 3
  }
}
```

### GET /admin/users
**List platform users with filtering and pagination**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Query** | `page` (int, default 1), `limit` (int, default 20), `search` (string), `role` (string), `profile_type` (student/educator/parent/multi/all), `status` (active/locked/pending/disabled) |
| **Response** | 200 OK |

### GET /admin/users/:id
**Get user details by ID**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID, required) |
| **Response** | 200 OK |

### PUT /admin/users/:id/status
**Update user account status or unlock account**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID, required) |
| **Body** | `status` (string: active/disabled/suspended), `reset_locked` (boolean) |
| **Response** | 200 OK |

### POST /admin/users/:id/role
**Assign or toggle user role**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID, required) |
| **Body** | `role_id` (integer, required), `active` (boolean, optional) |
| **Response** | 200 OK |

### POST /admin/users/:id/role/toggle
**Toggle user role** (alias)

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID, required) |
| **Body** | `role_id` (integer, required), `active` (boolean, optional) |
| **Response** | 200 OK |

### POST /admin/users/:id/permissions
**Toggle direct user permission**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID, required) |
| **Body** | `permission_id` (integer, required), `granted` (boolean, required) |
| **Response** | 200 OK |

### GET /admin/verifications/students
**List student document verifications**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Query** | `status` (string: pending/approved/rejected/all, default pending) |
| **Response** | 200 OK |

### POST /admin/verifications/students/:id/approve
**Approve student verification**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID - learner profile, required) |
| **Response** | 200 OK |

### POST /admin/verifications/students/:id/reject
**Reject student verification**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID - learner profile, required) |
| **Body** | `reason` (string, optional) |
| **Response** | 200 OK |

### GET /admin/roles
**List platform RBAC roles**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Response** | 200 OK |

### POST /admin/roles
**Create custom RBAC role**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Body** | `name` (string, required), `description` (string, optional), `permission_ids` (integer[], optional) |
| **Response** | 201 Created |

### PUT /admin/roles/:id
**Update RBAC role**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (integer, required) |
| **Body** | `name` (string, optional), `description` (string, optional), `permission_ids` (integer[], optional) |
| **Response** | 200 OK |

### GET /admin/permissions
**List platform permissions**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Response** | 200 OK |

---

## Institutions

### Public Endpoints

#### GET /invitations/validate
**Validate invitation token** (public)

| | |
|---|---|
| **Auth** | None |
| **Query** | `token` (string, required) |
| **Response** | 200 OK |

#### POST /invitations/decline
**Decline educator invitation** (public)

| | |
|---|---|
| **Auth** | None |
| **Body** | `token` (string, required) OR query `token` |
| **Response** | 200 OK |

---

### Authenticated Endpoints (BearerAuth)

#### POST /institutions
**Register a new institution**

| | |
|---|---|
| **Auth** | BearerAuth (requires institution representative profile) |
| **Body** | `name` (string, req), `institution_type` (string, req), `contact_email` (string, req), `contact_phone` (string, req), `region` (string, req), `city` (string, req), `address` (string, req) |
| **Response** | 201 Created |

#### GET /institutions/me
**Get my institution** (representative)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Response** | 200 OK |

#### GET /institutions/my
**Get my institutions** (all memberships)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Response** | 200 OK |

#### GET /institutions/:institution_id
**Get institution by ID**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID, required) |
| **Response** | 200 OK |

#### POST /institutions/:institution_id/verification-requests
**Submit institution verification request**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID, required) |
| **Content-Type** | multipart/form-data |
| **Form Fields** | `legal_name` (string, req), `registration_number` (string, req), `registration_date` (string, req, YYYY-MM-DD), `registration_certificate` (file, req), `registration_certificate_issuing_authority` (string, req), `registration_certificate_document_number` (string, opt), `registration_certificate_issue_date` (string, opt, YYYY-MM-DD), `registration_certificate_expiry_date` (string, opt, YYYY-MM-DD), `operation_license` (file, req), `operation_license_issuing_authority` (string, req), `operation_license_document_number` (string, opt), `operation_license_issue_date` (string, opt, YYYY-MM-DD), `operation_license_expiry_date` (string, opt, YYYY-MM-DD) |
| **Response** | 201 Created |

---

### Educator Invitations

#### POST /institutions/:institution_id/invitations
**Invite an educator to an institution**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID, required) |
| **Body** | `email` (string, req), `membership_type` (string: employee/contractor/guest, req), `role_id` (UUID, opt) |
| **Response** | 201 Created |

#### GET /institutions/:institution_id/invitations
**List educator invitations**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID, required) |
| **Query** | `page` (int, default 1), `limit` (int, default 20), `status` (pending/accepted/expired/revoked), `search` (string), `membership_type` (string), `role_id` (UUID) |
| **Response** | 200 OK |

#### POST /institutions/:institution_id/invitations/:invitation_id/resend
**Resend educator invitation**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `invitation_id` (UUID) |
| **Response** | 200 OK |

#### POST /institutions/:institution_id/invitations/:invitation_id/revoke
**Revoke educator invitation**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `invitation_id` (UUID) |
| **Response** | 200 OK |

#### POST /invitations/accept
**Accept invitation**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Body** | `token` (string, required) |
| **Response** | 200 OK |

---

### Roles & Permissions

#### GET /institutions/:institution_id/roles
**Get available institution roles**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID, required) |
| **Response** | 200 OK |

#### GET /institutions/:institution_id/permissions
**Get available permissions**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID, required) |
| **Response** | 200 OK |

#### PUT /institutions/:institution_id/roles/:role_id/permissions
**Update role permissions** (replace full set)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `role_id` (UUID) |
| **Body** | `permission_ids` (integer[], required) |
| **Response** | 200 OK |

#### PUT /institutions/:institution_id/roles/:role_id/permissions/:permission_id
**Toggle role permission** (grant/revoke single)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `role_id` (UUID), `permission_id` (integer) |
| **Body** | `granted` (boolean, required) |
| **Response** | 200 OK |

---

### Member Management

#### GET /institutions/:institution_id/members
**List institution members**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID, required) |
| **Query** | `page` (int, default 1), `limit` (int, default 20), `status` (active/pending/suspended/revoked/all), `membership_type` (employee/contractor/guest), `role` (string), `type` (employee/educator/learner/all), `search` (string) |
| **Response** | 200 OK |

#### GET /institutions/:institution_id/members/:member_id
**Get single institution member details**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `member_id` (UUID) |
| **Response** | 200 OK |

#### PATCH /institutions/:institution_id/members/:member_id/status
**Update institution member status**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `member_id` (UUID) |
| **Body** | `status` (string: active/suspended/revoked, required), `reason` (string, optional) |
| **Response** | 200 OK |

#### PUT /institutions/:institution_id/members/:member_id/roles
**Assign role to educator member**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `member_id` (UUID) |
| **Body** | `role_id` (UUID, required) |
| **Response** | 200 OK |

---

## Admin Institution Endpoints (BearerAuth + Admin)

### GET /admin/institutions
**List all registered institutions (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Query** | `page`, `limit`, `search`, `operational_status`, `verification_status`, `institution_type`, `sort_by`, `sort_order` |
| **Response** | 200 OK |

### GET /admin/institutions/:institution_id
**Get institution details (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `institution_id` (UUID) |
| **Response** | 200 OK |

### GET /admin/institution-verification-requests
**List verification requests (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Query** | `page`, `limit`, `status`, `search`, `sort_by`, `sort_order`, `exclude_approved` |
| **Response** | 200 OK |

### GET /admin/institution-verification-requests/summary
**Get verification summary (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Response** | 200 OK |

### GET /admin/institution-verification-requests/:request_id
**Get verification request details (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `request_id` (UUID) |
| **Response** | 200 OK |

### GET /admin/institution-verification-documents/:document_id/download
**Download verification document (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `document_id` (UUID) |
| **Query** | `inline` (boolean, optional) |
| **Response** | File download |

### PATCH /admin/institution-verification-documents/:document_id/review
**Review verification document (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `document_id` (UUID) |
| **Body** | `status` (string: approved/rejected, required), `notes` (string, optional) |
| **Response** | 200 OK |

### PATCH /admin/institution-verification-requests/:request_id/decision
**Apply final decision (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `request_id` (UUID) |
| **Body** | `decision` (string: approved/rejected, required), `notes` (string, optional), `reason` (string, optional) |
| **Response** | 200 OK |

### GET /admin/institutions/:institution_id/roles
**List roles provisioned for institution (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `institution_id` (UUID) |
| **Response** | 200 OK |

### POST /admin/institutions/:institution_id/roles
**Assign/provision role to institution (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `institution_id` (UUID) |
| **Body** | `platform_role_id` (integer, optional), `name` (string), `slug` (string), `description` (string, optional), `permission_ids` (integer[], optional) |
| **Response** | 200 OK |

### DELETE /admin/institutions/:institution_id/roles/:role_id
**Delete role from institution (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `institution_id` (UUID), `role_id` (UUID) |
| **Response** | 200 OK |

### POST /admin/roles/:role_id/assign-institutions
**Batch assign platform role to institutions (admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `role_id` (integer) |
| **Body** | `institution_ids` (UUID[], required) |
| **Response** | 200 OK |

---

## Courses

All course endpoints are under `/courses` unless noted.

### Public Endpoints (Optional Auth)

#### GET /courses
**List courses** (public, filtered by status)

| | |
|---|---|
| **Auth** | Optional BearerAuth |
| **Query** | `page` (int, default 1), `limit` (int, default 20), `status` (draft/published/archived/pending_review/revision_required/rejected/inst_pending_review), `category_id` (UUID), `search` (string), `sort_by` (created_at/updated_at/title), `sort_order` (asc/desc) |
| **Response** | 200 OK |

#### GET /courses/categories
**List all categories**

| | |
|---|---|
| **Auth** | Optional BearerAuth |
| **Response** | 200 OK |

#### GET /courses/:id
**Get course details**

| | |
|---|---|
| **Auth** | Optional BearerAuth |
| **Path** | `id` (UUID, required) |
| **Response** | 200 OK |

#### GET /courses/:id/modules
**List course modules**

| | |
|---|---|
| **Auth** | Optional BearerAuth |
| **Path** | `id` (UUID, required) |
| **Response** | 200 OK |

#### GET /courses/:id/modules/:moduleId/lessons
**List lessons in a module**

| | |
|---|---|
| **Auth** | Optional BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID) |
| **Response** | 200 OK |

#### GET /courses/:id/reviews
**List course reviews**

| | |
|---|---|
| **Auth** | Optional BearerAuth |
| **Path** | `id` (UUID) |
| **Response** | 200 OK |

#### GET /courses/:id/materials
**List course materials**

| | |
|---|---|
| **Auth** | Optional BearerAuth |
| **Path** | `id` (UUID) |
| **Response** | 200 OK |

#### GET /courses/:id/categories
**List course categories**

| | |
|---|---|
| **Auth** | Optional BearerAuth |
| **Path** | `id` (UUID) |
| **Response** | 200 OK |

#### GET /courses/:id/modules/:moduleId/lessons/:lessonId/materials
**List lesson materials**

| | |
|---|---|
| **Auth** | Optional BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID), `lessonId` (UUID) |
| **Response** | 200 OK |

---

### Authenticated Endpoints (BearerAuth)

#### POST /courses
**Create course** (educator + institution check)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Body** | `title` (string, req), `description` (string, req), `short_description` (string, opt), `category_id` (UUID, req), `level` (string: beginner/intermediate/advanced, req), `thumbnail_url` (string, opt), `institution_id` (UUID, req), `price` (number, opt, default 0), `is_free` (boolean, opt, default true) |
| **Response** | 201 Created |

#### PUT /courses/:id
**Update course** (educator ownership verified)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID, required) |
| **Body** | Same as create (all optional) |
| **Response** | 200 OK |

#### POST /courses/:id/archive
**Archive course** (educator ownership verified)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID, required) |
| **Response** | 200 OK |

#### POST /courses/:id/submit-review
**Submit course for platform admin review**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID, required) |
| **Response** | 200 OK |

#### POST /courses/:id/submit-institution-review
**Submit course for institution review**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID, required) |
| **Response** | 200 OK |

---

### Modules & Lessons

#### POST /courses/:id/modules
**Create course module**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID, required) |
| **Body** | `title` (string, req), `description` (string, opt), `order` (integer, opt) |
| **Response** | 201 Created |

#### PUT /courses/:id/modules/:moduleId
**Update course module**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID) |
| **Body** | `title` (string, opt), `description` (string, opt), `order` (integer, opt) |
| **Response** | 200 OK |

#### DELETE /courses/:id/modules/:moduleId
**Delete course module**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID) |
| **Response** | 200 OK |

#### POST /courses/:id/modules/:moduleId/lessons
**Create lesson**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID) |
| **Body** | `title` (string, req), `description` (string, opt), `content_type` (string: video/document/text/quiz, req), `content_url` (string, opt), `duration_minutes` (integer, opt), `order` (integer, opt), `is_free_preview` (boolean, opt) |
| **Response** | 201 Created |

#### PUT /courses/:id/modules/:moduleId/lessons/:lessonId
**Update lesson**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID), `lessonId` (UUID) |
| **Body** | Same as create (all optional) |
| **Response** | 200 OK |

#### DELETE /courses/:id/modules/:moduleId/lessons/:lessonId
**Delete lesson**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID), `lessonId` (UUID) |
| **Response** | 200 OK |

#### GET /courses/:id/modules/:moduleId/lessons/:lessonId
**Get lesson details**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID), `lessonId` (UUID) |
| **Response** | 200 OK |

---

### Enrollment & Reviews

#### POST /courses/:id/enroll
**Enroll in course**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID, required) |
| **Response** | 200 OK |

#### POST /courses/:id/reviews
**Create review**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID, required) |
| **Body** | `rating` (integer, 1-5, req), `comment` (string, opt) |
| **Response** | 201 Created |

#### PUT /courses/:id/reviews/:reviewId
**Update review**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `reviewId` (UUID) |
| **Body** | `rating` (integer, 1-5, opt), `comment` (string, opt) |
| **Response** | 200 OK |

#### PUT /courses/reviews/:reviewId
**Update review** (alternative route)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `reviewId` (UUID) |
| **Body** | `rating` (integer, 1-5, opt), `comment` (string, opt) |
| **Response** | 200 OK |

---

### Materials

#### POST /courses/:id/materials
**Create course material**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID, required) |
| **Body** | `title` (string, req), `description` (string, opt), `file_url` (string, req), `file_type` (string, req), `file_size` (integer, opt) |
| **Response** | 201 Created |

#### DELETE /courses/:id/materials/:materialId
**Delete course material**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `materialId` (UUID) |
| **Response** | 200 OK |

#### POST /courses/:id/modules/:moduleId/lessons/:lessonId/materials
**Create lesson material**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID), `lessonId` (UUID) |
| **Body** | `title` (string, req), `description` (string, opt), `file_url` (string, req), `file_type` (string, req), `file_size` (integer, opt) |
| **Response** | 201 Created |

#### DELETE /courses/:id/modules/:moduleId/lessons/:lessonId/materials/:materialId
**Delete lesson material**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID), `moduleId` (UUID), `lessonId` (UUID), `materialId` (UUID) |
| **Response** | 200 OK |

---

### Private File Serving

#### GET /courses/uploads/private/*filepath
**Serve private file** (with course access control)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `filepath` (path, required) |
| **Response** | File download |

---

## Admin Course Review (BearerAuth + Admin)

### GET /admin/courses/pending-review
**List courses pending platform review**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Response** | 200 OK |

### POST /admin/courses/:id/approve
**Approve course (platform admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID) |
| **Response** | 200 OK |

### POST /admin/courses/:id/request-revisions
**Request revisions (platform admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID) |
| **Body** | `reason` (string, required) |
| **Response** | 200 OK |

### POST /admin/courses/:id/reject
**Reject course (platform admin)**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID) |
| **Body** | `reason` (string, required) |
| **Response** | 200 OK |

---

## Institution Course Review (BearerAuth)

### GET /institutions/:institution_id/courses/pending-review
**List courses pending institution review**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID) |
| **Response** | 200 OK |

### POST /institutions/:institution_id/courses/:id/approve
**Approve course (institution representative)**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `id` (UUID) |
| **Response** | 200 OK |

### POST /institutions/:institution_id/courses/:id/request-revisions
**Request revisions (institution representative)**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `id` (UUID) |
| **Body** | `reason` (string, required) |
| **Response** | 200 OK |

### POST /institutions/:institution_id/courses/:id/reject
**Reject course (institution representative)**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `institution_id` (UUID), `id` (UUID) |
| **Body** | `reason` (string, required) |
| **Response** | 200 OK |

---

## Admin Course Entitlements (BearerAuth + Admin)

### POST /admin/courses/:id/entitlements
**Grant course entitlement**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID) |
| **Body** | `learner_id` (UUID, required) |
| **Response** | 201 Created |

### DELETE /admin/courses/:id/entitlements/:learnerId
**Revoke course entitlement**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID), `learnerId` (UUID) |
| **Response** | 200 OK |

### GET /admin/courses/:id/entitlements
**List course entitlements**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID) |
| **Response** | 200 OK |

### GET /admin/courses/:id/entitlements/:learnerId
**Get specific entitlement**

| | |
|---|---|
| **Auth** | BearerAuth + Admin |
| **Path** | `id` (UUID), `learnerId` (UUID) |
| **Response** | 200 OK |

---

## Enrollments

All enrollment endpoints require **BearerAuth** under `/enrollments`.

### GET /enrollments
**List enrollments** (for authenticated user)

| | |
|---|---|
| **Auth** | BearerAuth |
| **Query** | `page`, `limit`, `status`, `course_id` |
| **Response** | 200 OK |

### GET /enrollments/:enrollmentId
**Get enrollment details**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `enrollmentId` (UUID) |
| **Response** | 200 OK |

### POST /enrollments/:enrollmentId/lessons/:lessonId/progress
**Update lesson progress**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `enrollmentId` (UUID), `lessonId` (UUID) |
| **Body** | `completed` (boolean, req), `progress_percentage` (integer, 0-100, opt), `watch_time_seconds` (integer, opt) |
| **Response** | 200 OK |

### GET /enrollments/:enrollmentId/lessons/:lessonId/progress
**Get lesson progress**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `enrollmentId` (UUID), `lessonId` (UUID) |
| **Response** | 200 OK |

### POST /enrollments/:enrollmentId/certificate
**Issue certificate**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `enrollmentId` (UUID) |
| **Response** | 200 OK |

### GET /enrollments/:enrollmentId/certificate
**Get certificate**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `enrollmentId` (UUID) |
| **Response** | 200 OK |

---

## Notifications

All notification endpoints require **BearerAuth** under `/notifications`.

### GET /notifications
**List notifications**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Query** | `limit` (int, default 20, max 100), `page` (int, default 1) |
| **Response** | 200 OK |

### PATCH /notifications/mark-all-read
**Mark all as read**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Response** | 200 OK |

### PATCH /notifications/:id/read
**Mark notification as read**

| | |
|---|---|
| **Auth** | BearerAuth |
| **Path** | `id` (UUID) |
| **Response** | 200 OK |

---

## Error Codes

| HTTP Status | Code | Description |
|---|---|---|
| 400 | BAD_REQUEST | Invalid request payload or parameters |
| 401 | UNAUTHORIZED | Missing or invalid authentication token |
| 403 | FORBIDDEN | Insufficient permissions or ownership |
| 404 | NOT_FOUND | Resource not found |
| 409 | CONFLICT | Resource already exists or constraint violation |
| 413 | PAYLOAD_TOO_LARGE | File upload exceeds size limit |
| 415 | UNSUPPORTED_MEDIA_TYPE | Invalid file format |
| 422 | UNPROCESSABLE_ENTITY | Validation failed (e.g., password complexity) |
| 429 | TOO_MANY_REQUESTS | Account locked due to failed attempts |
| 500 | INTERNAL_SERVER_ERROR | Unexpected server error |

**Error Response Format:**
```json
{
  "success": false,
  "message": "Human-readable error message",
  "error": "Technical error details"
}
```

---

## Course Status Values

| Status | Description |
|---|---|
| `draft` | Course being edited by educator |
| `published` | Live and available for enrollment |
| `archived` | Archived by educator |
| `pending_review` | Submitted for platform admin review |
| `revision_required` | Platform admin requested revisions |
| `rejected` | Rejected by platform admin |
| `inst_pending_review` | Submitted for institution review |

---

## User Roles

| Role | Description |
|---|---|
| `admin` | Platform administrator |
| `educator` | Course creator/teacher |
| `student` / `learner` | Course enrollee |
| `parent` | Linked to learner profile |
| `institution_representative` | Manages institution |

---

## Institution Status Values

| Status | Description |
|---|---|
| `pending_verification` | Awaiting document submission |
| `under_review` | Documents submitted, awaiting admin review |
| `verified` | Approved by platform admin |
| `rejected` | Rejected by platform admin |
| `suspended` | Temporarily suspended |

---

## Institution Membership Types

| Type | Description |
|---|---|
| `employee` | Full-time staff |
| `contractor` | Contract-based |
| `guest` | Guest/invite |

---

## Institution Roles (System)

| Role Slug | Description |
|---|---|
| `representative` | Institution representative (owner) |
| `admin` | Institution administrator |
| `educator` | Educator member |
| `staff` | General staff |

---

## Document Types

| Type | Description |
|---|---|
| `registration_certificate` | Business registration certificate |
| `operation_license` | Operating license |

---

## Pagination

All list endpoints support:
- `page` (default: 1)
- `limit` (default: 20, max: 100)

Response includes:
```json
{
  "data": [...],
  "total": 100,
  "page": 1,
  "limit": 20,
  "total_pages": 5
}
```

---

## Swagger UI

Interactive API documentation available at:
```
http://localhost:8080/swagger/index.html
```

---

*Generated from backend route handlers. Last updated: 2026-11-27*