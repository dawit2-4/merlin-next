package storage

import (
	"context"
	"io"
	"os"
	"testing"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

// TestS3StoreRoundTrip exercises S3Store against a real S3-compatible
// endpoint (MinIO in docker-compose for local dev). It only runs when
// S3_TEST_ENDPOINT is set (e.g. localhost:9000) with
// S3_TEST_ACCESS_KEY / S3_TEST_SECRET_KEY; otherwise it skips, so CI
// without a running store stays green. The bucket is created by the
// test and removed afterwards.
func TestS3StoreRoundTrip(t *testing.T) {
	endpoint := os.Getenv("S3_TEST_ENDPOINT")
	if endpoint == "" {
		t.Skip("S3_TEST_ENDPOINT not set; skipping live S3 test")
	}
	ctx := context.Background()
	accessKey := os.Getenv("S3_TEST_ACCESS_KEY")
	secretKey := os.Getenv("S3_TEST_SECRET_KEY")
	bucket := "adadinext-s3-test"

	client, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: false,
	})
	if err != nil {
		t.Fatalf("minio client: %v", err)
	}
	if err := client.MakeBucket(ctx, bucket, minio.MakeBucketOptions{}); err != nil {
		t.Fatalf("MakeBucket: %v", err)
	}
	defer func() {
		// Empty the bucket, then remove it.
		for obj := range client.ListObjects(ctx, bucket, minio.ListObjectsOptions{Recursive: true}) {
			_ = client.RemoveObject(ctx, bucket, obj.Key, minio.RemoveObjectOptions{})
		}
		_ = client.RemoveBucket(ctx, bucket)
	}()

	store, err := NewS3Store(endpoint, bucket, accessKey, secretKey, false)
	if err != nil {
		t.Fatalf("NewS3Store: %v", err)
	}
	if store.Driver() != "s3" {
		t.Errorf("Driver() = %q, want s3", store.Driver())
	}

	key := "courses/test/materials/file.pdf"
	data := []byte("%PDF-1.4 live s3 test content")
	checksum, err := store.Put(ctx, key, data, "application/pdf")
	if err != nil {
		t.Fatalf("Put: %v", err)
	}
	if checksum != Checksum(data) {
		t.Errorf("checksum = %q, want %q", checksum, Checksum(data))
	}
	exists, err := store.Exists(ctx, key)
	if err != nil || !exists {
		t.Fatalf("Exists after Put = %v, %v", exists, err)
	}
	reader, err := store.Get(ctx, key)
	if err != nil {
		t.Fatalf("Get: %v", err)
	}
	buf, err := io.ReadAll(reader)
	_ = reader.Close()
	if err != nil {
		t.Fatalf("read: %v", err)
	}
	if string(buf) != string(data) {
		t.Errorf("Get returned %q, want %q", buf, data)
	}
	// Replace: overwrite the same key with new content.
	replacement := []byte("%PDF-1.4 replacement content")
	if _, err := store.Put(ctx, key, replacement, "application/pdf"); err != nil {
		t.Fatalf("replace Put: %v", err)
	}
	reader, err = store.Get(ctx, key)
	if err != nil {
		t.Fatalf("Get after replace: %v", err)
	}
	buf2, err := io.ReadAll(reader)
	_ = reader.Close()
	if err != nil {
		t.Fatalf("read after replace: %v", err)
	}
	if string(buf2) != string(replacement) {
		t.Errorf("Get after replace returned %q, want %q", buf2, replacement)
	}
	if err := store.Delete(ctx, key); err != nil {
		t.Fatalf("Delete: %v", err)
	}
	if exists, _ := store.Exists(ctx, key); exists {
		t.Error("object still exists after Delete")
	}
	if _, err := store.Get(ctx, key); err == nil {
		t.Error("Get of deleted object should fail")
	}
}
