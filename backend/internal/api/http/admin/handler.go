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

	response.Success(c, http.StatusOK, "Admin verification successful", gin.H{
		"is_admin": isAdmin,
		"user":     user,
	})
}

func (h *Handler) GetStats(c *gin.Context) {
	stats, err := h.service.GetDashboardStats(c.Request.Context())
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to fetch platform stats", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Dashboard stats fetched successfully", stats)
}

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

	response.Success(c, http.StatusOK, "Users retrieved successfully", gin.H{
		"users": users,
		"total": total,
		"page":  page,
		"limit": limit,
	})
}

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

func (h *Handler) ListStudentVerifications(c *gin.Context) {
	status := c.DefaultQuery("status", "pending")
	items, err := h.service.ListStudentVerifications(c.Request.Context(), status)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to fetch student verifications", err.Error())
		return
	}
	response.Success(c, http.StatusOK, "Student verifications retrieved successfully", items)
}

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

func (h *Handler) ToggleUserRole(c *gin.Context) {
	h.AssignUserRole(c)
}

type TogglePermissionRequest struct {
	PermissionID int  `json:"permission_id" binding:"required"`
	Granted      bool `json:"granted"`
}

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
