package middleware

import (
	"log"
	"net/http"

	"github.com/adadiko-org/NEXT/backend/internal/infrastructure/response"
	"github.com/gin-gonic/gin"
)

// Recovery returns a middleware that recovers from panics and returns a structured 500 JSON response.
func Recovery() gin.HandlerFunc {
	return func(c *gin.Context) {
		defer func() {
			if r := recover(); r != nil {
				log.Printf("[PANIC RECOVERED] %v", r)
				response.Error(c, http.StatusInternalServerError, "Internal server error occurred", "An unexpected error occurred")
				c.Abort()
			}
		}()
		c.Next()
	}
}
