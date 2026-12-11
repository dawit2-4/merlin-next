package storage

import (
	"context"
	"os"
	"path/filepath"
	"testing"

	"github.com/adadiko-org/NEXT/backend/internal/config"
)

func testStorageConfig(driver, endpoint, bucket, accessKey, secretKey string, useSSL bool) config.StorageConfig {
	return config.StorageConfig{
		Driver: driver, S3Endpoint: endpoint, S3Bucket: bucket,
		S3AccessKey: accessKey, S3SecretKey: secretKey, S3UseSSL: useSSL,
	}
}

func TestLocalDiskStoreRoundTrip(t *testing.T) {
	ctx := context.Background()
	root := t.TempDir()
	store := NewLocalDiskStore(root)

	key := "courses/abc/materials/123-file.pdf"
	data := []byte("%PDF-1.4 fake pdf content")
	checksum, err := store.Put(ctx, key, data, "application/pdf")
	if err != nil {
		t.Fatalf("Put: %v", err)
	}
	if checksum == "" || checksum != Checksum(data) {
		t.Errorf("checksum = %q, want sha256 of data", checksum)
	}
	exists, err := store.Exists(ctx, key)
	if err != nil || !exists {
		t.Fatalf("Exists after Put = %v, %v", exists, err)
	}
	// The object lives under the store root, at the key's relative path.
	if _, err := os.Stat(filepath.Join(root, key)); err != nil {
		t.Errorf("object file missing under root: %v", err)
	}
	reader, err := store.Get(ctx, key)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	got := make([]byte, len(data))
	if _, err := reader.Read(got); err != nil {
		t.Fatalf("read: %v", err)
	}
	_ = reader.Close()
	if string(got) != string(data) {
		t.Errorf("Get returned %q, want %q", got, data)
	}
	// Delete removes it; deleting again is a no-op.
	if err := store.Delete(ctx, key); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	if exists, _ := store.Exists(ctx, key); exists {
		t.Error("object still exists after Delete")
	}
	if err := store.Delete(ctx, key); err != nil {
		t.Errorf("second Delete should be a no-op, got %v", err)
	}
	if _, err := store.Get(ctx, key); err == nil {
		t.Error("Get of deleted object should fail")
	}
}

func TestLocalDiskStoreRejectsTraversalKeys(t *testing.T) {
	ctx := context.Background()
	store := NewLocalDiskStore(t.TempDir())
	for _, bad := range []string{"", "../escape", "courses/../../etc/passwd", "/absolute", `a\b`, "courses/./../x"} {
		if _, err := store.Put(ctx, bad, []byte("x"), "text/plain"); err == nil {
			t.Errorf("Put(%q) should reject the key", bad)
		}
		if _, err := store.Get(ctx, bad); err == nil {
			t.Errorf("Get(%q) should reject the key", bad)
		}
	}
}

func TestNewStoreValidation(t *testing.T) {
	if _, err := NewStore(testStorageConfig("local", "", "", "", "", false)); err != nil {
		t.Errorf("local driver should always validate, got %v", err)
	}
	if _, err := NewStore(testStorageConfig("s3", "", "bucket", "key", "secret", false)); err == nil {
		t.Error("s3 driver with empty endpoint must fail fast")
	}
	if _, err := NewStore(testStorageConfig("s3", "localhost:9000", "", "key", "secret", false)); err == nil {
		t.Error("s3 driver with empty bucket must fail fast")
	}
	if _, err := NewStore(testStorageConfig("s3", "localhost:9000", "bucket", "", "", false)); err == nil {
		t.Error("s3 driver with empty credentials must fail fast")
	}
	if _, err := NewStore(testStorageConfig("bogus", "", "", "", "", false)); err == nil {
		t.Error("unknown driver must fail fast")
	}
}
