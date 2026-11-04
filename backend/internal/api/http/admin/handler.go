package admin

import (
	"net/http"
	"strconv"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/response"
	"github.com/adadiko-org/NEXT/backend/internal/modules/admin/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/admin/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

type Handler struct {
	service service.AdminService
}

func NewHandler(service service.AdminService) *Handler {
	return &Handler{service: service}
}

func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	admin := rg.Group("/admin")
	{
		admin.GET("/me", h.GetMe)
		admin.GET("/stats", h.GetStats)

		// Users & Profiles management
		admin.GET("/users", h.ListUsers)
		admin.GET("/users/:id", h.GetUser)
		admin.PUT("/users/:id/status", h.UpdateUserStatus)
		admin.POST("/users/:id/role", h.AssignUserRole)
		admin.POST("/users/:id/role/toggle", h.ToggleUserRole)
		admin.POST("/users/:id/permissions", h.ToggleUserPermission)

		// Verifications & Approvals
		admin.GET("/verifications/students", h.ListStudentVerifications)
		admin.POST("/verifications/students/:id/approve", h.ApproveStudentVerification)
		admin.POST("/verifications/students/:id/reject", h.RejectStudentVerification)

		// Roles & Permissions management
		admin.GET("/roles", h.ListRoles)
		admin.POST("/roles", h.CreateRole)
		admin.PUT("/roles/:id", h.UpdateRole)
		admin.GET("/permissions", h.ListPermissions)
	}
}

// AdminMeResponse represents the admin identity verification response payload.
type AdminMeResponse struct {
	IsAdmin bool                      `json:"is_admin"`
	User    *domain.AdminUserListItem `json:"user"`
}

// GetMe godoc
// @Summary      Verify administrator session
// @Description  Check if the authenticated user has administrative privileges and return user details
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} response.Response{data=AdminMeResponse}
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/me [get]
func (h *Handler) GetMe(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Not authenticated", "User ID not found in context")
		return
	}
	userID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return
	}

	isAdmin, err := h.service.IsUserAdmin(c.Request.Context(), userID)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to verify admin status", err.Error())
		return
	}

	user, _ := h.service.GetUser(c.Request.Context(), userID)

	response.Success(c, http.StatusOK, "Admin verification successful", AdminMeResponse{
		IsAdmin: isAdmin,
		User:    user,
	})
}

// GetStats godoc
// @Summary      Platform operations statistics
// @Description  Fetch platform metrics including total users, student/educator/parent counts, and pending verifications
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} response.Response{data=domain.AdminStats}
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/stats [get]
func (h *Handler) GetStats(c *gin.Context) {
	stats, err := h.service.GetDashboardStats(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to fetch platform stats", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Dashboard stats fetched successfully", stats)
}

// UserListResponse represents the paginated user directory response payload.
type UserListResponse struct {
	Users []domain.AdminUserListItem `json:"users"`
	Total int64                      `json:"total"`
	Page  int                        `json:"page"`
	Limit int                        `json:"limit"`
}

// ListUsers godoc
// @Summary      List platform users with filtering and pagination
// @Description  Retrieve paginated list of users filtered by role, profile type, account status, or search keywords
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Param        page query int false "Page number" default(1)
// @Param        limit query int false "Page size" default(20)
// @Param        search query string false "Search query by name or email"
// @Param        role query string false "Filter by role (e.g. admin, student, content-creator)"
// @Param        profile_type query string false "Filter by profile type (student, educator, parent, multi, all)"
// @Param        status query string false "Filter by account status (active, locked, pending, disabled)"
// @Success      200 {object} response.Response{data=UserListResponse}
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/users [get]
func (h *Handler) ListUsers(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "20"))
	search := c.Query("search")
	role := c.Query("role")
	profileType := c.Query("profile_type")
	status := c.Query("status")

	filter := domain.UserFilter{
		Search:      search,
		Role:        role,
		ProfileType: profileType,
		Status:      status,
		Page:        page,
		Limit:       limit,
	}

	users, total, err := h.service.ListUsers(c.Request.Context(), filter)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve user directory", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Users retrieved successfully", UserListResponse{
		Users: users,
		Total: total,
		Page:  page,
		Limit: limit,
	})
}

// GetUser godoc
// @Summary      Get user details by ID
// @Description  Retrieve detailed user account information, attached profiles (learner, educator, parent), and inherited permissions
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "User UUID"
// @Success      200 {object} response.Response{data=domain.AdminUserListItem}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /admin/users/{id} [get]
func (h *Handler) GetUser(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid user ID", err.Error())
		return
	}

	user, err := h.service.GetUser(c.Request.Context(), id)
	if err != nil {
		response.Error(c, http.StatusNotFound, "User not found", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "User details retrieved successfully", user)
}

type UpdateUserStatusRequest struct {
	Status      string `json:"status"`
	ResetLocked bool   `json:"reset_locked"`
}

// UpdateUserStatus godoc
// @Summary      Update user account status or unlock account
// @Description  Update account status (active, disabled, suspended) and optionally reset failed login attempts and lockout
// @Tags         admin
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "User UUID"
// @Param        request body UpdateUserStatusRequest true "User status update payload"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/users/{id}/status [put]
func (h *Handler) UpdateUserStatus(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid user ID", err.Error())
		return
	}

	var req UpdateUserStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	if err := h.service.UpdateUserStatus(c.Request.Context(), id, req.Status, req.ResetLocked); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to update user status", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "User status updated successfully", nil)
}

// ListStudentVerifications godoc
// @Summary      List student document verifications
// @Description  Retrieve student grade level certificate verification submissions filtered by status
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Param        status query string false "Verification status (pending, approved, rejected, all)" default(pending)
// @Success      200 {object} response.Response{data=[]domain.StudentVerificationItem}
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/verifications/students [get]
func (h *Handler) ListStudentVerifications(c *gin.Context) {
	status := c.DefaultQuery("status", "pending")
	items, err := h.service.ListStudentVerifications(c.Request.Context(), status)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to fetch student verifications", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Student verifications retrieved successfully", items)
}

// ApproveStudentVerification godoc
// @Summary      Approve student verification
// @Description  Approve a student's grade level verification document and mark profile verified
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Learner profile UUID"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/verifications/students/{id}/approve [post]
func (h *Handler) ApproveStudentVerification(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid learner profile ID", err.Error())
		return
	}

	if err := h.service.ApproveStudentVerification(c.Request.Context(), id); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to approve student verification", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Student grade level verification approved successfully", nil)
}

type RejectVerificationRequest struct {
	Reason string `json:"reason"`
}

// RejectStudentVerification godoc
// @Summary      Reject student verification
// @Description  Reject a student's grade level verification document with an optional reason/note
// @Tags         admin
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "Learner profile UUID"
// @Param        request body RejectVerificationRequest false "Rejection reason payload"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/verifications/students/{id}/reject [post]
func (h *Handler) RejectStudentVerification(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid learner profile ID", err.Error())
		return
	}

	var req RejectVerificationRequest
	_ = c.ShouldBindJSON(&req)

	if err := h.service.RejectStudentVerification(c.Request.Context(), id, req.Reason); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to reject student verification", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Student verification rejected", nil)
}

// ListRoles godoc
// @Summary      List platform RBAC roles
// @Description  Retrieve all system and custom RBAC roles with associated permissions and assigned user counts
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} response.Response{data=[]domain.RoleItem}
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/roles [get]
func (h *Handler) ListRoles(c *gin.Context) {
	roles, err := h.service.ListRoles(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to fetch roles", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Roles retrieved successfully", roles)
}

type CreateRoleRequest struct {
	Name          string `json:"name" binding:"required"`
	Description   string `json:"description"`
	PermissionIDs []int  `json:"permission_ids"`
}

// CreateRole godoc
// @Summary      Create custom RBAC role
// @Description  Create a new custom platform role with specified permissions
// @Tags         admin
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body CreateRoleRequest true "Create role payload"
// @Success      201 {object} response.Response{data=domain.RoleItem}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Router       /admin/roles [post]
func (h *Handler) CreateRole(c *gin.Context) {
	var req CreateRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	role, err := h.service.CreateRole(c.Request.Context(), req.Name, req.Description, req.PermissionIDs)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Failed to create role", err.Error())
		return
	}

	response.Success(c, http.StatusCreated, "Role created successfully", role)
}

type UpdateRoleRequest struct {
	Name          string `json:"name"`
	Description   string `json:"description"`
	PermissionIDs []int  `json:"permission_ids"`
}

// UpdateRole godoc
// @Summary      Update RBAC role
// @Description  Update a custom role's name, description, and assigned permissions
// @Tags         admin
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path int true "Role ID"
// @Param        request body UpdateRoleRequest true "Update role payload"
// @Success      200 {object} response.Response{data=domain.RoleItem}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Router       /admin/roles/{id} [put]
func (h *Handler) UpdateRole(c *gin.Context) {
	roleID, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid role ID", err.Error())
		return
	}

	var req UpdateRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	role, err := h.service.UpdateRole(c.Request.Context(), roleID, req.Name, req.Description, req.PermissionIDs)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Failed to update role", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Role updated successfully", role)
}

// ListPermissions godoc
// @Summary      List platform permissions
// @Description  Retrieve all available system permissions grouped by module
// @Tags         admin
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} response.Response{data=[]domain.PermissionItem}
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/permissions [get]
func (h *Handler) ListPermissions(c *gin.Context) {
	permissions, err := h.service.ListPermissions(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to fetch permissions", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Permissions retrieved successfully", permissions)
}

type AssignRoleRequest struct {
	RoleID int   `json:"role_id" binding:"required"`
	Active *bool `json:"active,omitempty"`
}

// AssignUserRole godoc
// @Summary      Assign or toggle user role
// @Description  Assign or change active status of a role on a user account
// @Tags         admin
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "User UUID"
// @Param        request body AssignRoleRequest true "Role assignment payload"
// @Success      200 {object} response.Response{data=domain.AdminUserListItem}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/users/{id}/role [post]
func (h *Handler) AssignUserRole(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid user ID", err.Error())
		return
	}

	var req AssignRoleRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	active := true
	if req.Active != nil {
		active = *req.Active
	}

	if err := h.service.ToggleUserRole(c.Request.Context(), id, req.RoleID, active); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to update role for user", err.Error())
		return
	}

	// Return updated user item
	user, _ := h.service.GetUser(c.Request.Context(), id)
	response.Success(c, http.StatusOK, "User role updated successfully", user)
}

// ToggleUserRole godoc
// @Summary      Toggle user role
// @Description  Activate or deactivate a role for a user (alias for role assignment)
// @Tags         admin
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "User UUID"
// @Param        request body AssignRoleRequest true "Role toggle payload"
// @Success      200 {object} response.Response{data=domain.AdminUserListItem}
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/users/{id}/role/toggle [post]
func (h *Handler) ToggleUserRole(c *gin.Context) {
	h.AssignUserRole(c)
}

type TogglePermissionRequest struct {
	PermissionID int  `json:"permission_id" binding:"required"`
	Granted      bool `json:"granted"`
}

// ToggleUserPermission godoc
// @Summary      Toggle direct user permission
// @Description  Grant or revoke a direct permission on a user account
// @Tags         admin
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        id path string true "User UUID"
// @Param        request body TogglePermissionRequest true "Permission toggle payload"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      403 {object} response.Response
// @Failure      500 {object} response.Response
// @Router       /admin/users/{id}/permissions [post]
func (h *Handler) ToggleUserPermission(c *gin.Context) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid user ID", err.Error())
		return
	}

	var req TogglePermissionRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}

	if err := h.service.ToggleUserPermission(c.Request.Context(), id, req.PermissionID, req.Granted); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to update user permission", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "User permission toggled successfully", nil)
}
