package domain

// HealthResponse represents the health endpoint response payload.
type HealthResponse struct {
	Status   string `json:"status"`
	Version  string `json:"version"`
	Database string `json:"database"`
}
