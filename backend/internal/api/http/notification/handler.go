package notification

import (
	"errors"
	"net/http"
	"strconv"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/response"
	"github.com/adadiko-org/NEXT/backend/internal/modules/notification/domain"
	"github.com/adadiko-org/NEXT/backend/internal/modules/notification/service"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// Handler handles notification HTTP routes.
type Handler struct {
	service service.Service
}

// NewHandler constructs a new Handler.
func NewHandler(s service.Service) *Handler {
	return &Handler{service: s}
}

// RegisterRoutes registers notification routes under an authenticated router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.GET("/notifications", h.ListNotifications)
	rg.PATCH("/notifications/mark-all-read", h.MarkAllAsRead)
	rg.PATCH("/notifications/:id/read", h.MarkAsRead)
}

// ListNotifications retrieves paginated notifications for the authenticated user.
func (h *Handler) ListNotifications(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	userID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return
	}

	limit := 20
	offset := 0
	if l := c.Query("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil && parsed > 0 && parsed <= 100 {
			limit = parsed
		}
	}
	if p := c.Query("page"); p != "" {
		if parsed, err := strconv.Atoi(p); err == nil && parsed > 1 {
			offset = (parsed - 1) * limit
		}
	}

	result, err := h.service.ListForUser(c.Request.Context(), userID, limit, offset)
	if err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to retrieve notifications", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Notifications retrieved successfully", result)
}

// MarkAsRead marks a specific notification as read.
func (h *Handler) MarkAsRead(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	userID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return
	}

	notifIDStr := c.Param("id")
	notifID, err := uuid.Parse(notifIDStr)
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid notification ID", "id must be a valid UUID")
		return
	}

	if err := h.service.MarkAsRead(c.Request.Context(), notifID, userID); err != nil {
		if errors.Is(err, domain.ErrNotificationNotFound) {
			// Another user's notification and a nonexistent ID look
			// identical here on purpose.
			response.Error(c, http.StatusNotFound, "Notification not found", err.Error())
			return
		}
		response.Error(c, http.StatusInternalServerError, "Failed to mark notification as read", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "Notification marked as read", nil)
}

// MarkAllAsRead marks all unread notifications for the authenticated user as read.
func (h *Handler) MarkAllAsRead(c *gin.Context) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return
	}
	userID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return
	}

	if err := h.service.MarkAllAsRead(c.Request.Context(), userID); err != nil {
		response.Error(c, http.StatusInternalServerError, "Failed to mark notifications as read", err.Error())
		return
	}

	response.Success(c, http.StatusOK, "All notifications marked as read", nil)
}
