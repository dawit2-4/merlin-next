package health

import (
	"net/http"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/response"
	_ "github.com/adadiko-org/NEXT/backend/internal/modules/health/domain"
	healthService "github.com/adadiko-org/NEXT/backend/internal/modules/health/service"
	"github.com/gin-gonic/gin"
)

// Handler handles HTTP requests for the health module delivery layer.
type Handler struct {
	service healthService.Service
}

// NewHandler constructs a new health delivery handler.
func NewHandler(service healthService.Service) *Handler {
	return &Handler{service: service}
}

// RegisterRoutes registers the health endpoints on the provided Gin router group.
func (h *Handler) RegisterRoutes(rg *gin.RouterGroup) {
	rg.GET("/health", h.CheckHealth)
}

// CheckHealth godoc
// @Summary      Health check
// @Description  Get system status and database connection health
// @Tags         health
// @Produce      json
// @Success      200  {object}  response.Response{data=domain.HealthResponse}
// @Router       /health [get]
func (h *Handler) CheckHealth(c *gin.Context) {
	status := h.service.Check(c.Request.Context())
	response.Success(c, http.StatusOK, "Service is healthy", status)
}
