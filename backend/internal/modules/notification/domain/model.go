package domain

import (
	"time"

	"github.com/google/uuid"
)

const (
	NotificationTypeInstitutionApproved    = "institution_verification_approved"
	NotificationTypeInstitutionRejected    = "institution_verification_rejected"
	NotificationTypeInstitutionRequiresInfo = "institution_verification_requires_info"
)

// Notification represents a system notification sent to a user.
type Notification struct {
	ID            uuid.UUID  `gorm:"type:uuid;primaryKey;default:gen_random_uuid()" json:"id"`
	UserID        uuid.UUID  `gorm:"type:uuid;not null;index" json:"user_id"`
	InstitutionID *uuid.UUID `gorm:"type:uuid;index" json:"institution_id,omitempty"`
	Title         string     `gorm:"type:varchar(255);not null" json:"title"`
	Message       string     `gorm:"type:text;not null" json:"message"`
	Type          string     `gorm:"type:varchar(50);not null" json:"type"`
	ReferenceID   *uuid.UUID `gorm:"type:uuid" json:"reference_id,omitempty"`
	IsRead        bool       `gorm:"type:boolean;not null;default:false;index" json:"is_read"`
	CreatedAt     time.Time  `gorm:"type:timestamptz;not null;default:CURRENT_TIMESTAMP" json:"created_at"`
}

// TableName returns the table name for Notification.
func (Notification) TableName() string {
	return "notifications"
}
