// Package storage is the S3-compatible object-storage abstraction for
// course files (P2). Two drivers exist:
//
//   - LocalDiskStore: dev fallback, rooted at ./uploads/private (the same
//     directory the existing authorized ServePrivateFile proxy already
//     serves). Keys are relative paths under that root.
//   - S3Store: any S3-compatible store (MinIO in docker-compose for local
//     dev) via minio-go/v7.
//
// Files are NEVER exposed through permanent public URLs: the DB stores
// only the storage key, and reads go through the existing authorized
// ServePrivateFile proxy (service.GetPrivateObject), which checks
// CanViewCourseContent first.
package storage

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"strings"

	"github.com/adadiko-org/NEXT/backend/internal/config"
	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

// Store is the minimal object-store surface the course service needs.
type Store interface {
	// Driver returns "local" or "s3".
	Driver() string
	// Put stores data under key and returns its SHA-256 hex checksum.
	Put(ctx context.Context, key string, data []byte, contentType string) (checksum string, err error)
	// Get returns a reader for the object; the caller must close it.
	Get(ctx context.Context, key string) (io.ReadCloser, error)
	// Delete removes the object; deleting a missing object is a no-op.
	Delete(ctx context.Context, key string) error
	// Exists reports whether the object is present.
	Exists(ctx context.Context, key string) (bool, error)
}

var (
	// ErrObjectNotFound is returned by Get/Delete when the key is absent.
	ErrObjectNotFound = errors.New("object not found")
	// ErrInvalidKey is returned for keys that would escape the store root.
	ErrInvalidKey = errors.New("invalid storage key")
)

// CleanKey validates a storage key: relative, no "..", no leading slash,
// no backslashes. Storage keys come from DB rows and URL paths, so every
// store entry point must reject traversal keys.
func CleanKey(key string) (string, error) {
	if key == "" {
		return "", fmt.Errorf("%w: empty key", ErrInvalidKey)
	}
	if strings.Contains(key, "\\") || strings.HasPrefix(key, "/") {
		return "", fmt.Errorf("%w: %q", ErrInvalidKey, key)
	}
	// Reject any ".." segment in the raw key before cleaning normalises
	// it away (e.g. "courses/./../x" would otherwise clean to "x").
	for _, seg := range strings.Split(key, "/") {
		if seg == ".." {
			return "", fmt.Errorf("%w: %q", ErrInvalidKey, key)
		}
	}
	cleaned := filepath.ToSlash(filepath.Clean(key))
	if cleaned == "." || cleaned == "/" || strings.HasPrefix(cleaned, "../") || strings.Contains(cleaned, "/../") {
		return "", fmt.Errorf("%w: %q", ErrInvalidKey, key)
	}
	return cleaned, nil
}

// Checksum returns the SHA-256 hex digest of data.
func Checksum(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

// NewStore builds the store for a StorageConfig. The "local" driver is
// the dev fallback; "s3" requires endpoint/bucket/credentials (validated
// by config.StorageConfig.ValidateStorage at startup — fail fast, never
// invent values). Production credentials are provisioned separately.
func NewStore(cfg config.StorageConfig) (Store, error) {
	if err := cfg.ValidateStorage(); err != nil {
		return nil, err
	}
	if cfg.Driver == "s3" {
		return NewS3Store(cfg.S3Endpoint, cfg.S3Bucket, cfg.S3AccessKey, cfg.S3SecretKey, cfg.S3UseSSL)
	}
	return NewLocalDiskStore(cfg.LocalRoot), nil
}

// ---------- Local disk store ----------

// LocalDiskStore stores objects as files under root (./uploads/private
// by default — the directory ServePrivateFile already serves).
type LocalDiskStore struct {
	root string
}

// NewLocalDiskStore creates a LocalDiskStore rooted at root.
func NewLocalDiskStore(root string) *LocalDiskStore {
	return &LocalDiskStore{root: root}
}

func (s *LocalDiskStore) Driver() string { return "local" }

func (s *LocalDiskStore) resolve(key string) (string, error) {
	cleaned, err := CleanKey(key)
	if err != nil {
		return "", err
	}
	absRoot, err := filepath.Abs(s.root)
	if err != nil {
		return "", err
	}
	full := filepath.Join(absRoot, cleaned)
	if !strings.HasPrefix(full, absRoot+string(os.PathSeparator)) && full != absRoot {
		return "", fmt.Errorf("%w: %q", ErrInvalidKey, key)
	}
	return full, nil
}

func (s *LocalDiskStore) Put(ctx context.Context, key string, data []byte, contentType string) (string, error) {
	_ = contentType // local files carry no content-type metadata
	full, err := s.resolve(key)
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(filepath.Dir(full), 0o755); err != nil {
		return "", fmt.Errorf("create object directory: %w", err)
	}
	// Write atomically via a temp file in the same directory.
	tmp, err := os.CreateTemp(filepath.Dir(full), ".upload-*")
	if err != nil {
		return "", fmt.Errorf("create temp object: %w", err)
	}
	tmpName := tmp.Name()
	defer os.Remove(tmpName)
	if _, err := tmp.Write(data); err != nil {
		_ = tmp.Close()
		return "", fmt.Errorf("write object: %w", err)
	}
	if err := tmp.Close(); err != nil {
		return "", fmt.Errorf("close object: %w", err)
	}
	if err := os.Rename(tmpName, full); err != nil {
		return "", fmt.Errorf("publish object: %w", err)
	}
	return Checksum(data), nil
}

func (s *LocalDiskStore) Get(ctx context.Context, key string) (io.ReadCloser, error) {
	full, err := s.resolve(key)
	if err != nil {
		return nil, err
	}
	f, err := os.Open(full)
	if err != nil {
		if os.IsNotExist(err) {
			return nil, ErrObjectNotFound
		}
		return nil, err
	}
	return f, nil
}

func (s *LocalDiskStore) Delete(ctx context.Context, key string) error {
	full, err := s.resolve(key)
	if err != nil {
		return err
	}
	if err := os.Remove(full); err != nil {
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	return nil
}

func (s *LocalDiskStore) Exists(ctx context.Context, key string) (bool, error) {
	full, err := s.resolve(key)
	if err != nil {
		return false, err
	}
	_, err = os.Stat(full)
	if err == nil {
		return true, nil
	}
	if os.IsNotExist(err) {
		return false, nil
	}
	return false, err
}

// ---------- S3-compatible store (MinIO) ----------

// S3Store stores objects in an S3-compatible bucket via minio-go/v7.
type S3Store struct {
	client *minio.Client
	bucket string
}

// NewS3Store creates an S3Store. endpoint is host:port (no scheme);
// useSSL selects https. Credentials come only from the environment via
// config.StorageConfig — never invented or committed.
func NewS3Store(endpoint, bucket, accessKey, secretKey string, useSSL bool) (*S3Store, error) {
	client, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: useSSL,
	})
	if err != nil {
		return nil, fmt.Errorf("create S3 client: %w", err)
	}
	return &S3Store{client: client, bucket: bucket}, nil
}

func (s *S3Store) Driver() string { return "s3" }

func (s *S3Store) Put(ctx context.Context, key string, data []byte, contentType string) (string, error) {
	cleaned, err := CleanKey(key)
	if err != nil {
		return "", err
	}
	_, err = s.client.PutObject(ctx, s.bucket, cleaned, bytes.NewReader(data), int64(len(data)),
		minio.PutObjectOptions{ContentType: contentType})
	if err != nil {
		return "", fmt.Errorf("put object %q: %w", cleaned, err)
	}
	return Checksum(data), nil
}

func (s *S3Store) Get(ctx context.Context, key string) (io.ReadCloser, error) {
	cleaned, err := CleanKey(key)
	if err != nil {
		return nil, err
	}
	obj, err := s.client.GetObject(ctx, s.bucket, cleaned, minio.GetObjectOptions{})
	if err != nil {
		return nil, err
	}
	if _, err := obj.Stat(); err != nil {
		_ = obj.Close()
		if minio.ToErrorResponse(err).Code == "NoSuchKey" {
			return nil, ErrObjectNotFound
		}
		return nil, err
	}
	return obj, nil
}

func (s *S3Store) Delete(ctx context.Context, key string) error {
	cleaned, err := CleanKey(key)
	if err != nil {
		return err
	}
	if err := s.client.RemoveObject(ctx, s.bucket, cleaned, minio.RemoveObjectOptions{}); err != nil {
		return fmt.Errorf("delete object %q: %w", cleaned, err)
	}
	return nil
}

func (s *S3Store) Exists(ctx context.Context, key string) (bool, error) {
	cleaned, err := CleanKey(key)
	if err != nil {
		return false, err
	}
	_, err = s.client.StatObject(ctx, s.bucket, cleaned, minio.StatObjectOptions{})
	if err == nil {
		return true, nil
	}
	if minio.ToErrorResponse(err).Code == "NoSuchKey" {
		return false, nil
	}
	return false, err
}
