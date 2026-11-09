package domain

import (
	"context"

	"github.com/google/uuid"
)

// NotificationRepository defines persistence operations for user notifications.
type NotificationRepository interface {
	Create(ctx context.Context, notif *Notification) error
	ListByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]Notification, int64, int64, error)
	MarkAsRead(ctx context.Context, notifID uuid.UUID, userID uuid.UUID) error
	MarkAllAsRead(ctx context.Context, userID uuid.UUID) error
}
