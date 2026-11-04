package response

import (
	"github.com/gin-gonic/gin"
)

// Response represents a standard JSON API response payload.
type Response struct {
	Success bool   `json:"success"`
	Message string `json:"message,omitempty"`
	Data    any    `json:"data,omitempty"`
	Error   any    `json:"error,omitempty"`
}

// Success writes a standard success JSON response.
func Success(c *gin.Context, statusCode int, message string, data any) {
	c.JSON(statusCode, Response{
		Success: true,
		Message: message,
		Data:    data,
	})
}

// Error writes a standard error JSON response.
func Error(c *gin.Context, statusCode int, message string, err any) {
	var errDetails any
	if e, ok := err.(error); ok && e != nil {
		errDetails = e.Error()
	} else {
		errDetails = err
	}

	c.JSON(statusCode, Response{
		Success: false,
		Message: message,
		Error:   errDetails,
	})
}

// ValidationError writes a 422 Unprocessable Entity or 400 Bad Request error response.
func ValidationError(c *gin.Context, err error) {
	Error(c, 422, "Validation failed", err.Error())
}
