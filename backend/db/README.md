# Database & Migrations

This directory contains versioned SQL schema migrations and assets for the Adadiko platform.

## Migration Structure

Migrations follow a standard sequential naming convention: `<VERSION>_<name>.<up|down>.sql`.

```text
db/
└── migrations/
    ├── 000001_init_schema.up.sql
    ├── 000001_init_schema.down.sql
    ├── 000002_create_auth_and_profiles.up.sql
    ├── 000002_create_auth_and_profiles.down.sql
    ...
    ├── 000015_add_reason_to_educator_institution_memberships.up.sql
    └── 000015_add_reason_to_educator_institution_memberships.down.sql
```

## Running Migrations

### 1. Automatic Execution at Application Startup (Recommended)
When the application starts, it automatically executes all pending migrations in order and seeds foundational roles, permissions, and the initial administrator account.

Startup sequence:
1. Load & validate configuration (`config.Load()`, `config.Validate()`)
2. Connect to database (`database.Connect()`)
3. Execute pending forward migrations under cluster-wide advisory lock (`database.Migrate()`)
4. Seed platform roles, permissions, and role-permission mappings (`database.SeedSystemData()`)
5. Seed or verify initial administrator account (`database.SeedInitialAdmin()`)
6. Start HTTP server

### 2. Run Migrations via Backend CLI
To run pending migrations without starting the HTTP web server:

```bash
cd backend
go run cmd/server/main.go -migrate-only
```

To run only the database seeder:

```bash
cd backend
go run cmd/server/main.go -seed-only
```

### 3. External Tool Compatibility (golang-migrate)
The migration runner stores migration versions directly in PostgreSQL `schema_migrations(version bigint, dirty boolean)`, making it 100% interoperable with the official `golang-migrate` CLI:

```bash
# Check version or migrate using golang-migrate CLI
migrate -path db/migrations -database "postgres://postgres:postgres@localhost:5432/adadiko_db?sslmode=disable" up
```

## Concurrency & High Availability
- Migrations and data seeders acquire cluster-wide PostgreSQL advisory locks (`pg_advisory_lock`), preventing race conditions when multiple application replicas or containers boot simultaneously.
- If a migration failure occurs, the version is flagged with `dirty = true` in `schema_migrations`, preventing subsequent migrations until resolved.
