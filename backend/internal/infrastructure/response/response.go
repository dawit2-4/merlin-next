package response

import (
	"github.com/adadiko-org/NEXT/backend/internal/modules/course/service"
	"github.com/gin-gonic/gin"
)

// Response represents a standard JSON API response payload.
type Response struct {
	Success bool   `json:"success"`
	Message string `json:"message,omitempty"`
	Data    any    `json:"data"`
	Error   any    `json:"error"`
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
	// Check if it's a structured publish validation error
	if validationErr, ok := err.(*service.PublishValidationError); ok {
		c.JSON(422, Response{
			Success: false,
			Message: "Publish validation failed",
			Error: map[string]any{
				"missing_title":        validationErr.MissingTitle,
				"missing_description":  validationErr.MissingDescription,
				"missing_category":     validationErr.MissingCategory,
				"missing_modules":      validationErr.MissingModules,
				"missing_lessons":      validationErr.MissingLessons,
			},
		})
		return
	}
	// Fallback to generic validation error
	Error(c, 422, "Validation failed", err.Error())
}
