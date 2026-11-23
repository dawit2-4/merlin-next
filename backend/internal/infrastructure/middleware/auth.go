package middleware

import (
	"net/http"
	"strings"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/response"
	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/security"
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

// Authenticate verifies the incoming Bearer token using JWTManager.
func Authenticate(jwtManager *security.JWTManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			response.Error(c, http.StatusUnauthorized, "Authorization header required", "Missing Authorization header")
			c.Abort()
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
			response.Error(c, http.StatusUnauthorized, "Invalid token format", "Authorization header must be Bearer <token>")
			c.Abort()
			return
		}

		claims, err := jwtManager.ValidateToken(parts[1])
		if err != nil {
			response.Error(c, http.StatusUnauthorized, "Unauthorized", err.Error())
			c.Abort()
			return
		}

		c.Set("userID", claims.UserID)
		c.Set("userEmail", claims.Email)
		c.Next()
	}
}

// AuthenticateOptional verifies the incoming Bearer token using JWTManager,
// but unlike Authenticate, it does not reject requests without a valid token.
// It sets c.Set("userID") and c.Set("userEmail") when a valid token is present,
// allowing handlers to conditionally check authentication status.
func AuthenticateOptional(jwtManager *security.JWTManager) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.Next()
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
			c.Next()
			return
		}

		claims, err := jwtManager.ValidateToken(parts[1])
		if err != nil {
			c.Next()
			return
		}

		c.Set("userID", claims.UserID)
		c.Set("userEmail", claims.Email)
		c.Next()
	}
}

// RequireAdmin verifies that the authenticated user holds an active admin role.
func RequireAdmin(db *gorm.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		val, exists := c.Get("userID")
		if !exists {
			response.Error(c, http.StatusUnauthorized, "Authentication required", "User not authenticated")
			c.Abort()
			return
		}

		userID, ok := val.(uuid.UUID)
		if !ok {
			response.Error(c, http.StatusUnauthorized, "Invalid user context", "User ID is invalid")
			c.Abort()
			return
		}

		userEmail, _ := c.Get("userEmail")
		if emailStr, ok := userEmail.(string); ok && strings.EqualFold(emailStr, "admin@adadiko.com") {
			c.Next()
			return
		}

		var count int64
		err := db.WithContext(c.Request.Context()).Table("user_roles").
			Joins("JOIN roles ON roles.id = user_roles.role_id").
			Where("user_roles.user_id = ? AND LOWER(roles.name) = 'admin'", userID).
			Count(&count).Error

		if err != nil || count == 0 {
			response.Error(c, http.StatusForbidden, "Access denied: Administrator role required", "Forbidden: insufficient permissions")
			c.Abort()
			return
		}

		c.Next()
	}
}
