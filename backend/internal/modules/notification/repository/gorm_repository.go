package repository

import (
	"context"

	"github.com/adadiko-org/NEXT/backend/internal/modules/notification/domain"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

// GormNotificationRepository implements domain.NotificationRepository using GORM.
type GormNotificationRepository struct {
	db *gorm.DB
}

// NewGormNotificationRepository constructs a new GormNotificationRepository.
func NewGormNotificationRepository(db *gorm.DB) *GormNotificationRepository {
	return &GormNotificationRepository{db: db}
}

func (r *GormNotificationRepository) Create(ctx context.Context, notif *domain.Notification) error {
	return r.db.WithContext(ctx).Create(notif).Error
}

func (r *GormNotificationRepository) ListByUserID(ctx context.Context, userID uuid.UUID, limit, offset int) ([]domain.Notification, int64, int64, error) {
	var notifs []domain.Notification
	var total int64
	var unread int64

	if err := r.db.WithContext(ctx).Model(&domain.Notification{}).
		Where("user_id = ?", userID).
		Count(&total).Error; err != nil {
		return nil, 0, 0, err
	}

	if err := r.db.WithContext(ctx).Model(&domain.Notification{}).
		Where("user_id = ? AND is_read = false", userID).
		Count(&unread).Error; err != nil {
		return nil, 0, 0, err
	}

	if limit <= 0 {
		limit = 20
	}

	// id is the stable tiebreaker: notifications created in the same
	// instant must keep one deterministic order across offset pages,
	// otherwise load-more can duplicate or skip rows.
	err := r.db.WithContext(ctx).
		Where("user_id = ?", userID).
		Order("created_at DESC, id DESC").
		Limit(limit).
		Offset(offset).
		Find(&notifs).Error
	if err != nil {
		return nil, 0, 0, err
	}

	return notifs, total, unread, nil
}

func (r *GormNotificationRepository) MarkAsRead(ctx context.Context, notifID uuid.UUID, userID uuid.UUID) error {
	// Scoped to the owner: another user's notification matches no row.
	// Zero rows affected means "not yours or does not exist" — reported
	// as not-found so the API never claims a success that did not happen.
	result := r.db.WithContext(ctx).Model(&domain.Notification{}).
		Where("id = ? AND user_id = ?", notifID, userID).
		Update("is_read", true)
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected == 0 {
		return domain.ErrNotificationNotFound
	}
	return nil
}

func (r *GormNotificationRepository) MarkAllAsRead(ctx context.Context, userID uuid.UUID) error {
	return r.db.WithContext(ctx).Model(&domain.Notification{}).
		Where("user_id = ? AND is_read = false", userID).
		Update("is_read", true).Error
}
