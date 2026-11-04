# Database & Migrations

This directory contains database-related assets, including SQL migrations and schema definitions.

## Folder Structure

```text
db/
└── migrations/
    ├── 000001_init_schema.up.sql    # Schema forward migration
    └── 000001_init_schema.down.sql  # Schema rollback migration
```

## Migration Tools

You can run these migrations using tools like [golang-migrate](https://github.com/golang-migrate/migrate) or [goose](https://github.com/pressly/goose):

```bash
# Example with golang-migrate:
migrate -path db/migrations -database "postgres://postgres:postgres@localhost:5432/adadiko_db?sslmode=disable" up
```
