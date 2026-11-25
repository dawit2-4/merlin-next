# AdadiNEXT Course Management Architecture Investigation Report

**Investigation Date:** 2026-11-17  
**Scope:** Comprehensive analysis of course management system architecture for richer educator course-authoring features  
**Status:** Investigation only - no modifications made  

---

## Executive Summary

The AdadiNEXT course management system has a functional but basic foundation for course content management. The system supports plain-text lesson content with optional video URLs, and a materials system that expects external file URLs rather than direct file uploads. The existing file upload infrastructure (used for institution verification documents) is isolated in the auth/institution modules and not connected to course/lesson materials. 

**Key Finding:** The system is ready for Tiptap rich-text editor integration (Lesson.Content stores text, no schema changes needed for JSON), but requires significant infrastructure work to enable direct file uploads for course/lesson materials and secure delivery.

---

## 1. Lesson Content Architecture

### 1.1 Current Data Model

**Backend - `backend/internal/modules/course/domain/model.go`:**
```go
type Lesson struct {
    ID         uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    ModuleID   uuid.UUID `gorm:"type:uuid;not null;index"`
    Title      string    `gorm:"not null"`
    Content    string    `gorm:"type:text"`       // ← Plain text, can store JSON
    VideoURL   string    `gorm:"type:text"`
    DurationMin int      `gorm:"default:0"`
    OrderIndex int      `gorm:"not null;default:0"`
    IsPreview  bool      `gorm:"default:false"`
    // timestamps...
}
```

**Frontend - `frontend/src/types/course.ts`:**
```typescript
export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  content?: string;       // ← Optional string
  video_url?: string;
  duration_min: number;
  order_index: number;
  is_preview: boolean;
  created_at: string;
  updated_at: string;
}
```

### 1.2 Service Layer

**CreateLessonInput / UpdateLessonInput (`backend/internal/modules/course/service/service.go`):**
```go
type CreateLessonInput struct {
    Title       string
    Content     string       // No validation, accepts any string
    VideoURL    string
    DurationMin int
    OrderIndex  int
    IsPreview   bool
}

type UpdateLessonInput struct {
    Title       string
    Content     string       // No validation
    VideoURL    string
    DurationMin int
    OrderIndex  int
    IsPreview   bool
}
```

### 1.3 Frontend Components

**LessonForm (`frontend/src/features/course/components/LessonForm.tsx`):**
- Uses plain `<textarea>` for content input
- No rich-text editing capabilities
- Content passed directly as string to API

**LessonPlayer (`frontend/src/features/course/components/LessonPlayer.tsx`):**
```tsx
// Line 45-48: Renders content with dangerouslySetInnerHTML
<div
  className="prose prose-slate max-w-none"
  dangerouslySetInnerHTML={{ __html: lesson.content || "" }}
/>
```
- Renders raw HTML from content field
- No sanitization currently applied

### 1.4 API Endpoints

| Endpoint | Method | Auth | Handler |
|----------|--------|------|---------|
| `/courses/:id/modules/:moduleId/lessons` | POST | Educator | CreateLesson |
| `/courses/:id/modules/:moduleId/lessons/:lessonId` | PUT | Educator | UpdateLesson |
| `/courses/:id/modules/:moduleId/lessons/:lessonId` | GET | Optional | GetLesson |

### 1.5 Tiptap Compatibility Assessment

✅ **Ready for Tiptap JSON storage** - The `Content` field is `type:text` in PostgreSQL, which can store serialized Tiptap JSON (e.g., `{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Hello"}]}]}`)

✅ **No schema migration needed** - Existing `text` column accommodates JSON

⚠️ **Frontend changes required:**
- Replace `<textarea>` with Tiptap editor in `LessonForm.tsx`
- Update `LessonPlayer.tsx` to use Tiptap's `HTMLRenderer` or `ProseMirror` view instead of `dangerouslySetInnerHTML`
- Add content sanitization (DOMPurify) for security
- Handle both legacy plain text and new JSON formats during transition

---

## 2. File Storage Infrastructure

### 2.1 Current Upload Implementation

**Auth Module - Document Upload (`backend/internal/api/http/auth/handler.go`):**
```go
// UploadDocument - POST /api/v1/auth/upload-document
func (h *Handler) UploadDocument(c *gin.Context) {
    // 10MB limit
    const maxFileSize = 10 << 20  // 10 MB
    c.Request.Body = http.MaxBytesReader(c.Writer, c.Request.Body, maxFileSize)
    
    // Multipart form parsing
    file, header, err := c.Request.FormFile("file")
    
    // Allowed extensions
    allowedExts := map[string]bool{
        ".pdf": true, ".png": true, ".jpg": true, 
        ".jpeg": true, ".webp": true, ".doc": true, ".docx": true,
    }
    
    // Save to ./uploads/documents/{uuid}_{original_name}
    // Returns: { file_url: "/uploads/documents/...", file_name: "..." }
}
```

**Institution Module - Verification Documents (`backend/internal/modules/institution/service/service.go`):**
```go
func (s *Service) saveUploadedDocument(file *multipart.FileHeader, userID uuid.UUID) (string, error) {
    // Similar implementation, saves to ./uploads/documents/
    // Used for institution verification certificates
}
```

### 2.2 Static File Serving

**Router Configuration (`backend/internal/api/http/router.go:47`):**
```go
// Static files serving for uploaded documents
router.Static("/uploads", "./uploads")
```

This serves **ALL** files under `./uploads` publicly at `/uploads/**` with **no authentication or authorization checks**.

### 2.3 Storage Location

```
backend/
├── uploads/
│   └── documents/
│       ├── cd9bc2de-df87-4e0a-ae7c-e5a750287434_mermaid-diagram.png
│       └── f3ca0826-3e53-4715-ba61-69406b79a86f_mermaid-diagram.png
```

### 2.4 Frontend Upload Component

**DocumentUploadField (`frontend/src/components/forms/DocumentUploadField.tsx`):**
- Complete drag-and-drop upload component
- 10MB client-side validation
- Allowed types: PDF, PNG, JPG, JPEG, WEBP, DOC, DOCX
- Calls `authService.uploadDocument(file)` → POST `/api/v1/auth/upload-document`
- Displays preview link, replace/remove actions
- **Currently only used for institution verification**

### 2.5 Gap Analysis for Course Materials

| Feature | Auth/Institution Upload | Course/Lesson Materials |
|---------|------------------------|------------------------|
| Upload endpoint | ✅ `/api/v1/auth/upload-document` | ❌ None |
| File validation | ✅ 10MB, extension allowlist | ❌ N/A |
| Storage | ✅ `./uploads/documents/` | ❌ Expects external URL |
| Auth protection | ✅ JWT required | ❌ Materials public via `/uploads` |
| Frontend component | ✅ DocumentUploadField | ❌ Only URL input (CourseMaterialForm) |

---

## 3. Course/Lesson Material System

### 3.1 Data Models

**Backend - `backend/internal/modules/course/domain/model.go`:**
```go
type CourseMaterial struct {
    ID        uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    CourseID  uuid.UUID `gorm:"type:uuid;not null;index"`
    Title     string    `gorm:"not null"`
    FileURL   string    `gorm:"not null"`    // ← External URL expected
    FileType  string    `gorm:"not null"`    // MIME type
    FileSize  int64     `gorm:"default:0"`   // Bytes
    // timestamps...
}

type LessonMaterial struct {
    ID        uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    LessonID  uuid.UUID `gorm:"type:uuid;not null;index"`
    Title     string    `gorm:"not null"`
    FileURL   string    `gorm:"not null"`    // ← External URL expected
    FileType  string    `gorm:"not null"`
    FileSize  int64     `gorm:"default:0"`
    // timestamps...
}
```

### 3.2 Service Validation

**Material Validation (`backend/internal/modules/course/service/service.go`):**
```go
// AllowedMaterialFileTypes - MIME types allowed for materials
var AllowedMaterialFileTypes = []string{
    "application/pdf",
    "image/jpeg", "image/png", "image/gif",
    "video/mp4", "video/quicktime",
    "audio/mpeg", "audio/wav",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
}

// MaxMaterialFileSize - 50MB limit
const MaxMaterialFileSize = 50 * 1024 * 1024 // 50 MB

func validateMaterial(fileType string, fileSize int64) error {
    // Validates against AllowedMaterialFileTypes and MaxMaterialFileSize
}
```

**CreateMaterialInput:**
```go
type CreateMaterialInput struct {
    Title    string
    FileURL  string    // Expected to be pre-uploaded URL
    FileType string    // MIME type
    FileSize int64     // Size in bytes
}
```

### 3.3 Frontend Material Management

**CourseMaterialForm (`frontend/src/features/course/components/CourseMaterialForm.tsx`):**
```tsx
// File URL - plain text input
<input type="text" placeholder="https://example.com/file.pdf or upload path" />

// File Type - dropdown select
<select>
  <option value="application/pdf">PDF</option>
  <option value="image/jpeg">JPEG Image</option>
  // ... 10 MIME types listed
</select>

// File Size - NOT in form (backend field only)
```

**CourseMaterialList (`frontend/src/features/course/components/CourseMaterialList.tsx`):**
- Display only - shows title + file_type
- No preview, no download link generation
- Remove button only

**Manage Page Integration (`frontend/src/app/educator/courses/[id]/manage/page.tsx`):**
- Materials section for course-level materials
- Materials section per lesson (in ModuleCard)
- Uses `courseService.createCourseMaterial()` and `createLessonMaterial()`
- Both expect `file_url` to be provided externally

### 3.4 API Endpoints

| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/courses/:id/materials` | GET | Optional | List course materials |
| `/courses/:id/materials` | POST | Educator | Create course material (requires file_url) |
| `/courses/:id/materials/:materialId` | DELETE | Educator | Delete course material |
| `/courses/:id/modules/:moduleId/lessons/:lessonId/materials` | GET | Optional | List lesson materials |
| `/courses/:id/modules/:moduleId/lessons/:lessonId/materials` | POST | Educator | Create lesson material (requires file_url) |
| `/courses/:id/modules/:moduleId/lessons/:lessonId/materials/:materialId` | DELETE | Educator | Delete lesson material |

---

## 4. Security & Authorization Analysis

### 4.1 Current Authorization Model

**Course Access Control (`backend/internal/modules/course/service/service.go`):**
- `CreateCourse`: Educator must be member of institution
- `UpdateCourse/Publish/Archive`: Educator must own course (`course.EducatorID == userID`)
- `CreateModule/UpdateModule/DeleteModule`: Educator must own course
- `CreateLesson/UpdateLesson/DeleteLesson`: Educator must own course
- `GetLesson`: Public for published courses; enrolled students for draft; educator owner

**Material Access Control:**
- `CreateCourseMaterial/DeleteCourseMaterial`: Educator must own course
- `CreateLessonMaterial/DeleteLessonMaterial`: Educator must own lesson's course
- `ListCourseMaterials/ListLessonMaterials`: **No authorization check** - returns materials for any course/lesson ID

### 4.2 Security Vulnerabilities

#### CRITICAL: Public File Access via Static Route
**File:** `backend/internal/api/http/router.go:47`
```go
router.Static("/uploads", "./uploads")
```
- **All uploaded files accessible without authentication**
- Institution verification documents (PII) publicly accessible
- No authorization check on file download
- Any user with URL can access any uploaded document

#### HIGH: Material URL Exposure
- Materials store `file_url` pointing to `/uploads/documents/...`
- Material listing endpoints return full URLs
- Students/enrolled users can access materials directly via URL
- No enrollment verification on material access

#### MEDIUM: No File Type Enforcement on Upload
- Auth upload validates extensions but **not MIME types**
- File extension can be spoofed (e.g., `malicious.exe.pdf`)
- No virus/malware scanning

#### MEDIUM: No File Ownership Tracking
- Uploaded files in `./uploads/documents/` not linked to uploader
- Cannot enforce "educator can only delete their own uploads"
- Orphaned files on material deletion

### 4.3 Authorization Gaps for Rich Course Authoring

| Resource | Current Auth | Required for Rich Authoring |
|----------|-------------|----------------------------|
| Lesson content (Tiptap JSON) | Course ownership | Same + content sanitization |
| Lesson material files | Course ownership + external URL | Direct upload + enrollment-gated access |
| Course material files | Course ownership + external URL | Direct upload + enrollment-gated access |
| Video uploads | Not supported | Direct upload + streaming/CDN |
| Embedded images in Tiptap | Not supported | Upload + secure proxy |

---

## 5. Proposed Architecture for Rich Course Authoring

### 5.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      FRONTEND (Next.js)                         │
├─────────────────────────────────────────────────────────────────┤
│  LessonEditor (Tiptap)  │  MaterialUploader (Drag-drop)         │
│  - Rich text editing    │  - Direct file upload                 │
│  - Image/video embed    │  - Progress indication                │
│  - Content sanitization │  - Type/size validation               │
└──────────────┬──────────┬──────────────────────┬────────────────┘
               │          │                      │
               ▼          ▼                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                      BACKEND (Go/Gin)                           │
├─────────────────────────────────────────────────────────────────┤
│  /api/v1/uploads          │  /api/v1/courses/:id/materials      │
│  - POST   Upload file     │  - POST   Create (with upload_id)   │
│  - GET    Download (auth) │  - GET    List (enrollment-gated)   │
│  - DELETE Delete (owner)  │  - DELETE Remove                    │
│                           │                                     │
│  Storage Service          │  Authorization Middleware           │
│  - Local: ./uploads/      │  - Enrollment check for materials   │
│  - S3: Presigned URLs     │  - Educator ownership for CRUD      │
│  - CDN: CloudFront        │  - Public for published course      │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 Database Schema Changes

**New Tables:**

```sql
-- File uploads tracking
CREATE TABLE file_uploads (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploader_id     UUID NOT NULL REFERENCES users(id),
    original_name   TEXT NOT NULL,
    stored_path     TEXT NOT NULL,           -- Relative path in storage
    mime_type       TEXT NOT NULL,
    file_size       BIGINT NOT NULL,
    storage_provider TEXT NOT NULL DEFAULT 'local', -- 'local', 's3'
    status          TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'completed', 'failed'
    purpose         TEXT,                    -- 'lesson_content', 'course_material', 'lesson_material', 'verification'
    related_id      UUID,                    -- LessonID, CourseID, etc.
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_file_uploads_uploader ON file_uploads(uploader_id);
CREATE INDEX idx_file_uploads_purpose_related ON file_uploads(purpose, related_id);
CREATE INDEX idx_file_uploads_status ON file_uploads(status);
```

**Modify Existing Models:**

```go
// Lesson - Add content format tracking
type Lesson struct {
    // ... existing fields
    Content      string `gorm:"type:text"`
    ContentFormat string `gorm:"type:varchar(20);default:'text'"` // 'text', 'tiptap-json'
    // ... 
}

// CourseMaterial / LessonMaterial - Link to file_uploads
type CourseMaterial struct {
    // ... existing fields
    FileUploadID *uuid.UUID `gorm:"type:uuid;index"`  // FK to file_uploads
    FileUpload   *FileUpload `gorm:"foreignKey:FileUploadID"`
}

// Add FileUpload model
type FileUpload struct {
    ID              uuid.UUID `gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
    UploaderID      uuid.UUID `gorm:"type:uuid;not null;index"`
    OriginalName    string    `gorm:"not null"`
    StoredPath      string    `gorm:"not null"`
    MimeType        string    `gorm:"not null"`
    FileSize        int64     `gorm:"not null"`
    StorageProvider string    `gorm:"type:varchar(20);default:'local'"`
    Status          string    `gorm:"type:varchar(20);default:'pending'"`
    Purpose         string    `gorm:"type:varchar(50)"`
    RelatedID       *uuid.UUID `gorm:"type:uuid;index"`
    CreatedAt       time.Time
    UpdatedAt       time.Time
}
```

### 5.3 New API Endpoints

#### File Upload Service
| Endpoint | Method | Auth | Purpose |
|----------|--------|------|---------|
| `/api/v1/uploads` | POST | Educator/Student* | Upload file (multipart) |
| `/api/v1/uploads/:id` | GET | Enrolled/Educator | Download/stream file (with auth) |
| `/api/v1/uploads/:id` | DELETE | Owner | Delete uploaded file |
| `/api/v1/uploads/presign` | POST | Educator | Get S3 presigned URL (future) |

*Students only for assignment submissions (future)

#### Material Endpoints (Enhanced)
| Endpoint | Method | Auth | Changes |
|----------|--------|------|---------|
| `/courses/:id/materials` | POST | Educator | Accept `file_upload_id` instead of `file_url` |
| `/courses/:id/materials` | GET | Enrolled/Educator | **Add enrollment check** |
| `/courses/:id/modules/:moduleId/lessons/:lessonId/materials` | POST | Educator | Accept `file_upload_id` |
| `/courses/:id/modules/:moduleId/lessons/:lessonId/materials` | GET | Enrolled/Educator | **Add enrollment check** |

### 5.4 Frontend Component Architecture

#### New Components Required

**1. TiptapLessonEditor (`frontend/src/features/course/components/TiptapLessonEditor.tsx`)**
```tsx
interface TiptapLessonEditorProps {
  content: string;           // Tiptap JSON or legacy text
  contentFormat: 'text' | 'tiptap-json';
  onChange: (content: string, format: 'tiptap-json') => void;
  readonly?: boolean;
  // Extensions: Image, Video, Link, CodeBlock, Table, etc.
}
```
- Full Tiptap editor with AdadiNEXT design tokens
- Image upload → calls `/api/v1/uploads` → embeds as Tiptap image node
- Video upload → calls `/api/v1/uploads` → embeds as video node
- Content sanitization on output (DOMPurify)
- Backward compatible with legacy plain text

**2. MaterialUploader (`frontend/src/features/course/components/MaterialUploader.tsx`)**
```tsx
interface MaterialUploaderProps {
  onUploadComplete: (fileUpload: FileUpload) => void;
  allowedTypes?: string[];    // MIME types
  maxSizeMB?: number;         // Default 50MB
  purpose: 'course_material' | 'lesson_material';
  relatedId: string;          // CourseID or LessonID
}
```
- Drag-and-drop zone (reuse DocumentUploadField patterns)
- Progress bar, file validation
- Calls `/api/v1/uploads` directly
- Returns `FileUpload` object for material creation

**3. Enhanced MaterialForm (`frontend/src/features/course/components/MaterialForm.tsx`)**
```tsx
interface MaterialFormProps {
  onCreate: (material: { title: string; file_upload_id: string }) => void;
  // No more file_url/file_type inputs - derived from FileUpload
}
```
- Title input only
- File selected via MaterialUploader
- File type/size auto-populated from upload

**4. SecureMaterialList / MaterialPlayer**
- Material list with download buttons (authenticated)
- Inline preview for PDFs, images, audio, video
- Enrollment-gated access

### 5.5 Storage Abstraction Layer

**Backend - `backend/internal/infrastructure/storage/`:**
```go
// storage/interface.go
type StorageProvider interface {
    Upload(ctx context.Context, path string, reader io.Reader, size int64, mimeType string) error
    Download(ctx context.Context, path string) (io.ReadCloser, error)
    Delete(ctx context.Context, path string) error
    GetPresignedURL(ctx context.Context, path string, expiry time.Duration) (string, error)
    Exists(ctx context.Context, path string) (bool, error)
}

// storage/local.go - Local filesystem implementation
// storage/s3.go - S3 implementation (future)

// storage/service.go - High-level service
type StorageService struct {
    provider StorageProvider
    basePath string
}

func (s *StorageService) UploadFile(ctx context.Context, upload *domain.FileUpload, file multipart.File) error {
    path := filepath.Join(s.basePath, upload.StoredPath)
    return s.provider.Upload(ctx, path, file, upload.FileSize, upload.MimeType)
}

func (s *StorageService) ServeFile(ctx context.Context, upload *domain.FileUpload, w http.ResponseWriter, r *http.Request) error {
    // Authorization check happens BEFORE calling this
    reader, err := s.provider.Download(ctx, upload.StoredPath)
    // Set headers: Content-Type, Content-Disposition, Cache-Control
    // Support Range requests for video streaming
}
```

### 5.6 Authorization Middleware for File Access

```go
// middleware/FileAuthorization.go
func RequireMaterialAccess(fileUploadSvc *service.FileUploadService) gin.HandlerFunc {
    return func(c *gin.Context) {
        uploadID := c.Param("id")
        upload, err := fileUploadSvc.GetByID(c.Request.Context(), uploadID)
        if err != nil {
            response.Error(c, 404, "File not found")
            c.Abort()
            return
        }

        userID, _ := getUserID(c)
        
        switch upload.Purpose {
        case "course_material", "lesson_material":
            // Check enrollment or educator ownership
            if !isEnrolledOrEducator(c, upload.RelatedID) {
                response.Error(c, 403, "Not authorized to access this material")
                c.Abort()
                return
            }
        case "lesson_content":
            // Check lesson access (enrolled or educator)
            if !canAccessLesson(c, upload.RelatedID) {
                response.Error(c, 403, "Not authorized to access this content")
                c.Abort()
                return
            }
        case "verification":
            // Only admins and uploader
            if !isAdminOrUploader(c, upload.UploaderID) {
                response.Error(c, 403, "Not authorized")
                c.Abort()
                return
            }
        }
        
        c.Set("fileUpload", upload)
        c.Next()
    }
}
```

---

## 6. Implementation Roadmap

### Phase 1: Foundation (Week 1-2)
- [ ] Add `file_uploads` table migration
- [ ] Create `FileUpload` domain model and repository
- [ ] Implement `StorageService` with local provider
- [ ] Add `/api/v1/uploads` endpoints (POST, GET, DELETE)
- [ ] Add authorization middleware for file access
- [ ] **Remove** `router.Static("/uploads", "./uploads")` - serve via authenticated handler

### Phase 2: Tiptap Integration (Week 2-3)
- [ ] Add `content_format` column to `lessons` table
- [ ] Create `TiptapLessonEditor` component
- [ ] Create `TiptapLessonPlayer` component (read-only ProseMirror view)
- [ ] Add DOMPurify sanitization
- [ ] Add image/video upload handling in Tiptap (custom extensions)
- [ ] Migrate `LessonForm` to use `TiptapLessonEditor`
- [ ] Migrate `LessonPlayer` to use `TiptapLessonPlayer`

### Phase 3: Material Upload Integration (Week 3-4)
- [ ] Add `file_upload_id` FK to `course_materials` and `lesson_materials`
- [ ] Create `MaterialUploader` component (reuse `DocumentUploadField` patterns)
- [ ] Create enhanced `MaterialForm` (title + file upload)
- [ ] Update material service to accept `file_upload_id`
- [ ] Add enrollment-gated material listing
- [ ] Update `CourseMaterialList` to use secure download links

### Phase 4: Advanced Features (Week 4-5)
- [ ] Video streaming support (Range requests)
- [ ] PDF.js integration for in-browser PDF preview
- [ ] Material bulk upload
- [ ] File versioning for materials
- [ ] S3 storage provider implementation
- [ ] CDN integration (CloudFront)

### Phase 5: Polish & Migration (Week 5-6)
- [ ] Migrate existing materials to new system
- [ ] Legacy content format handling
- [ ] Comprehensive testing (auth, enrollment, edge cases)
- [ ] Performance optimization
- [ ] Documentation

---

## 7. Code References Summary

### Backend Files
| File | Purpose |
|------|---------|
| `backend/internal/modules/course/domain/model.go` | Lesson, CourseMaterial, LessonMaterial models |
| `backend/internal/modules/course/service/service.go` | CreateLessonInput, UpdateLessonInput, CreateMaterialInput, validateMaterial, AllowedMaterialFileTypes |
| `backend/internal/modules/course/handler.go` | CreateLesson, UpdateLesson, CreateCourseMaterial, CreateLessonMaterial, ListCourseMaterials, ListLessonMaterials |
| `backend/internal/api/http/auth/handler.go` | UploadDocument (institution verification) |
| `backend/internal/modules/institution/service/service.go` | saveUploadedDocument, validateAndDetectDocument |
| `backend/internal/api/http/router.go:47` | Static file serving (SECURITY ISSUE) |
| `backend/internal/infrastructure/middleware/auth.go` | Authenticate, AuthenticateOptional |

### Frontend Files
| File | Purpose |
|------|---------|
| `frontend/src/features/course/components/LessonForm.tsx` | Plain textarea for lesson content |
| `frontend/src/features/course/components/LessonPlayer.tsx` | dangerouslySetInnerHTML rendering |
| `frontend/src/features/course/components/CourseMaterialForm.tsx` | file_url text input + file_type dropdown |
| `frontend/src/features/course/components/CourseMaterialList.tsx` | Display materials (title + type) |
| `frontend/src/components/forms/DocumentUploadField.tsx` | Full upload component (auth module) |
| `frontend/src/app/educator/courses/[id]/manage/page.tsx` | Course management with materials |
| `frontend/src/app/student/enrollments/[enrollmentId]/lessons/[lessonId]/page.tsx` | Student lesson view |
| `frontend/src/features/course/services/courseService.ts` | All API calls including materials |
| `frontend/src/types/course.ts` | TypeScript interfaces matching backend |

---

## 8. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Data loss during content format migration | Medium | High | Migration script with rollback, dual-format support during transition |
| XSS via Tiptap content | High | Critical | DOMPurify on render, Content Security Policy headers |
| Unauthorized file access | High | Critical | Remove static route, implement auth middleware for all file access |
| Large file upload timeout | Medium | Medium | Chunked uploads, presigned S3 URLs, background processing |
| Storage cost growth | Low | Medium | Lifecycle policies, cleanup jobs, quotas |
| Video playback performance | Medium | Medium | CDN, adaptive streaming (HLS/DASH) for future |

---

## 9. Conclusion

The AdadiNEXT course management system has a solid foundation but requires significant infrastructure investment to support rich course authoring:

1. **Lesson content is Tiptap-ready** - No database changes needed for JSON storage
2. **File upload infrastructure exists but is isolated** - Auth/institution uploads not connected to courses
3. **Critical security gap** - Static file serving exposes all uploads publicly
4. **Material system expects external URLs** - Needs redesign for direct uploads with enrollment-gated access
5. **Frontend components need replacement** - LessonForm, LessonPlayer, CourseMaterialForm all require new implementations

The proposed 6-phase roadmap provides a path from basic Tiptap integration to a production-ready rich authoring system with secure file handling, enrollment-gated access, and cloud storage readiness.

---

*End of Investigation Report*