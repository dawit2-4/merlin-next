package auth

import (
	"errors"
	"net/http"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/response"
	"github.com/adadiko-org/NEXT/backend/internal/modules/auth/domain"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// Parent linking endpoints. Every handler resolves the caller from the
// JWT user ID and fails closed without an authenticated context, so the
// no-JWT route registration can never serve them anonymously. This
// replaces the old unauthenticated, ID-based POST /profiles/link-parent
// endpoint, which was removed: links are now created only by redeeming
// a learner-generated, single-use code.

func authenticatedUserID(c *gin.Context) (uuid.UUID, bool) {
	val, exists := c.Get("userID")
	if !exists {
		response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
		return uuid.Nil, false
	}
	userID, ok := val.(uuid.UUID)
	if !ok {
		response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID format is invalid")
		return uuid.Nil, false
	}
	return userID, true
}

func parentLinkingError(c *gin.Context, err error) {
	switch {
	case errors.Is(err, domain.ErrLearnerNotFound):
		response.Error(c, http.StatusNotFound, "Learner profile not found", err.Error())
	case errors.Is(err, domain.ErrParentNotFound):
		response.Error(c, http.StatusNotFound, "Parent profile not found", err.Error())
	case errors.Is(err, domain.ErrParentLinkNotFound):
		response.Error(c, http.StatusNotFound, "Link not found", err.Error())
	case errors.Is(err, domain.ErrLinkCodeInvalid),
		errors.Is(err, domain.ErrLinkCodeExpired),
		errors.Is(err, domain.ErrLinkCodeUsed),
		errors.Is(err, domain.ErrInvalidRelationshipType):
		response.Error(c, http.StatusBadRequest, err.Error(), err.Error())
	case errors.Is(err, domain.ErrMaxParentsReached),
		errors.Is(err, domain.ErrParentAlreadyLinked),
		errors.Is(err, domain.ErrSelfParentLinkInvalid):
		response.Error(c, http.StatusConflict, err.Error(), err.Error())
	case errors.Is(err, domain.ErrLinkCodeRateLimited):
		response.Error(c, http.StatusTooManyRequests, err.Error(), err.Error())
	default:
		response.Error(c, http.StatusInternalServerError, "Parent linking request failed", err.Error())
	}
}

// GenerateParentLinkCode godoc
// @Summary      Generate parent linking code
// @Description  The signed-in learner generates a single-use linking code (valid 24h) for a parent to redeem. Generating a new code invalidates the previous one.
// @Tags         auth
// @Produce      json
// @Security     BearerAuth
// @Success      201 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Router       /auth/profiles/learner/me/link-code [post]
func (h *Handler) GenerateParentLinkCode(c *gin.Context) {
	userID, ok := authenticatedUserID(c)
	if !ok {
		return
	}
	generated, err := h.service.GenerateParentLinkCode(c.Request.Context(), userID)
	if err != nil {
		parentLinkingError(c, err)
		return
	}
	response.Success(c, http.StatusCreated, "Linking code generated", generated)
}

// ListMyParents godoc
// @Summary      List my linked parents
// @Description  Parents linked to the signed-in learner.
// @Tags         auth
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /auth/profiles/learner/me/parents [get]
func (h *Handler) ListMyParents(c *gin.Context) {
	userID, ok := authenticatedUserID(c)
	if !ok {
		return
	}
	parents, err := h.service.ListMyParents(c.Request.Context(), userID)
	if err != nil {
		parentLinkingError(c, err)
		return
	}
	response.Success(c, http.StatusOK, "Linked parents retrieved successfully", parents)
}

// UnlinkParent godoc
// @Summary      Unlink a parent
// @Description  The signed-in learner removes one linked parent.
// @Tags         auth
// @Produce      json
// @Security     BearerAuth
// @Param        parentProfileId path string true "Parent profile UUID"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /auth/profiles/learner/me/parents/{parentProfileId} [delete]
func (h *Handler) UnlinkParent(c *gin.Context) {
	userID, ok := authenticatedUserID(c)
	if !ok {
		return
	}
	parentProfileID, err := uuid.Parse(c.Param("parentProfileId"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid parent profile ID format", err.Error())
		return
	}
	if err := h.service.UnlinkParent(c.Request.Context(), userID, parentProfileID); err != nil {
		parentLinkingError(c, err)
		return
	}
	response.Success(c, http.StatusOK, "Parent unlinked successfully", nil)
}

// RedeemParentLinkCode godoc
// @Summary      Redeem parent linking code
// @Description  The signed-in parent enters a learner-generated linking code to link to that learner (max 2 parents per learner).
// @Tags         auth
// @Accept       json
// @Produce      json
// @Security     BearerAuth
// @Param        request body RedeemLinkCodeRequest true "Linking code payload"
// @Success      201 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Failure      409 {object} response.Response
// @Failure      429 {object} response.Response
// @Router       /auth/profiles/parent/me/redeem-link-code [post]
func (h *Handler) RedeemParentLinkCode(c *gin.Context) {
	userID, ok := authenticatedUserID(c)
	if !ok {
		return
	}
	var req RedeemLinkCodeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		response.ValidationError(c, err)
		return
	}
	child, err := h.service.RedeemParentLinkCode(c.Request.Context(), userID, req.Code, req.RelationshipType)
	if err != nil {
		parentLinkingError(c, err)
		return
	}
	response.Success(c, http.StatusCreated, "Learner linked successfully", child)
}

// ListMyChildren godoc
// @Summary      List my linked learners
// @Description  Learners linked to the signed-in parent, with read-only course progress (name and progress only).
// @Tags         auth
// @Produce      json
// @Security     BearerAuth
// @Success      200 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /auth/profiles/parent/me/children [get]
func (h *Handler) ListMyChildren(c *gin.Context) {
	userID, ok := authenticatedUserID(c)
	if !ok {
		return
	}
	children, err := h.service.ListMyChildren(c.Request.Context(), userID)
	if err != nil {
		parentLinkingError(c, err)
		return
	}
	response.Success(c, http.StatusOK, "Linked learners retrieved successfully", children)
}

// GetMyChildProgress godoc
// @Summary      Get linked learner progress
// @Description  One linked learner's progress. The link is verified in the backend; unlinked learners return 404.
// @Tags         auth
// @Produce      json
// @Security     BearerAuth
// @Param        learnerProfileId path string true "Learner profile UUID"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /auth/profiles/parent/me/children/{learnerProfileId} [get]
func (h *Handler) GetMyChildProgress(c *gin.Context) {
	userID, ok := authenticatedUserID(c)
	if !ok {
		return
	}
	learnerProfileID, err := uuid.Parse(c.Param("learnerProfileId"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid learner profile ID format", err.Error())
		return
	}
	child, err := h.service.GetMyChildProgress(c.Request.Context(), userID, learnerProfileID)
	if err != nil {
		parentLinkingError(c, err)
		return
	}
	response.Success(c, http.StatusOK, "Learner progress retrieved successfully", child)
}

// UnlinkChild godoc
// @Summary      Unlink a learner
// @Description  The signed-in parent removes one linked learner.
// @Tags         auth
// @Produce      json
// @Security     BearerAuth
// @Param        learnerProfileId path string true "Learner profile UUID"
// @Success      200 {object} response.Response
// @Failure      400 {object} response.Response
// @Failure      401 {object} response.Response
// @Failure      404 {object} response.Response
// @Router       /auth/profiles/parent/me/children/{learnerProfileId} [delete]
func (h *Handler) UnlinkChild(c *gin.Context) {
	userID, ok := authenticatedUserID(c)
	if !ok {
		return
	}
	learnerProfileID, err := uuid.Parse(c.Param("learnerProfileId"))
	if err != nil {
		response.Error(c, http.StatusBadRequest, "Invalid learner profile ID format", err.Error())
		return
	}
	if err := h.service.UnlinkChild(c.Request.Context(), userID, learnerProfileID); err != nil {
		parentLinkingError(c, err)
		return
	}
	response.Success(c, http.StatusOK, "Learner unlinked successfully", nil)
}

// registerParentLinkingRoutes mounts the parent-linking endpoints on a
// profiles group (authenticated when a JWT manager is configured).
func registerParentLinkingRoutes(profiles *gin.RouterGroup, h *Handler) {
	profiles.POST("/learner/me/link-code", h.GenerateParentLinkCode)
	profiles.GET("/learner/me/parents", h.ListMyParents)
	profiles.DELETE("/learner/me/parents/:parentProfileId", h.UnlinkParent)
	profiles.POST("/parent/me/redeem-link-code", h.RedeemParentLinkCode)
	profiles.GET("/parent/me/children", h.ListMyChildren)
	profiles.GET("/parent/me/children/:learnerProfileId", h.GetMyChildProgress)
	profiles.DELETE("/parent/me/children/:learnerProfileId", h.UnlinkChild)
}
