package domain

import "errors"

// ErrNotificationNotFound is returned when a notification does not
// exist for the requesting user. Another user's notification and a
// nonexistent ID are indistinguishable on purpose, so existence of
// other users' notifications is never leaked.
var ErrNotificationNotFound = errors.New("notification not found")
