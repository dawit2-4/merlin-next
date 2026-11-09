package service

import (
	"context"

	"github.com/adadiko-org/NEXT/backend/internal/modules/notification/domain"
	"github.com/google/uuid"
)

// NotificationListResult represents paginated user notifications with total and unread counters.
type NotificationListResult struct {
	Notifications []domain.Notification `json:"notifications"`
	Total         int64                 `json:"total"`
	Unread        int64                 `json:"unread"`
}

// Service defines notification use cases.
type Service interface {
	Create(ctx context.Context, notif *domain.Notification) error
	ListForUser(ctx context.Context, userID uuid.UUID, limit, offset int) (*NotificationListResult, error)
	MarkAsRead(ctx context.Context, notifID uuid.UUID, userID uuid.UUID) error
	MarkAllAsRead(ctx context.Context, userID uuid.UUID) error
}

type notificationService struct {
	repo domain.NotificationRepository
}

// NewService constructs a new notification Service.
func NewService(repo domain.NotificationRepository) Service {
	return &notificationService{repo: repo}
}

func (s *notificationService) Create(ctx context.Context, notif *domain.Notification) error {
	return s.repo.Create(ctx, notif)
}

func (s *notificationService) ListForUser(ctx context.Context, userID uuid.UUID, limit, offset int) (*NotificationListResult, error) {
	notifs, total, unread, err := s.repo.ListByUserID(ctx, userID, limit, offset)
	if err != nil {
		return nil, err
	}
	if notifs == nil {
		notifs = []domain.Notification{}
	}
	return &NotificationListResult{
		Notifications: notifs,
		Total:         total,
		Unread:        unread,
	}, nil
}

func (s *notificationService) MarkAsRead(ctx context.Context, notifID uuid.UUID, userID uuid.UUID) error {
	return s.repo.MarkAsRead(ctx, notifID, userID)
}

func (s *notificationService) MarkAllAsRead(ctx context.Context, userID uuid.UUID) error {
	return s.repo.MarkAllAsRead(ctx, userID)
}
