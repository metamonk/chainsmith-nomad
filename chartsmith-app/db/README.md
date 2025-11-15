# Database Documentation

## Overview

Chartsmith uses PostgreSQL 15+ as its primary database. The database layer is implemented using the `pg` library (direct queries, no ORM) for simplicity and performance.

## Schema

### Tables

#### `users`
Stores user accounts authenticated via OAuth providers (Google, GitHub).

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `email` | VARCHAR(255) | User email (unique) |
| `name` | VARCHAR(255) | User display name |
| `image_url` | TEXT | Profile image URL |
| `provider` | VARCHAR(50) | OAuth provider ('google' \| 'github') |
| `provider_id` | VARCHAR(255) | Provider-specific user ID |
| `created_at` | TIMESTAMPTZ | Account creation timestamp |
| `updated_at` | TIMESTAMPTZ | Last update timestamp (auto-updated) |

**Constraints:**
- Unique: `(provider, provider_id)` - Prevents duplicate OAuth accounts

**Indexes:**
- `idx_users_email` - Fast email lookups
- `idx_users_provider` - Fast provider account lookups

#### `workspaces`
Represents Helm chart projects owned by users.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `user_id` | UUID | Foreign key to users |
| `name` | VARCHAR(255) | Workspace name |
| `description` | TEXT | Workspace description (optional) |
| `created_at` | TIMESTAMPTZ | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | Last update timestamp (auto-updated) |

**Constraints:**
- Foreign key: `user_id` references `users(id)` ON DELETE CASCADE
- Check: `LENGTH(TRIM(name)) >= 1` - Name must not be empty

**Indexes:**
- `idx_workspaces_user_id` - Fast user workspace lookups
- `idx_workspaces_created_at` - Sorted by creation time

#### `workspace_files`
Stores Helm chart files with full revision history.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `workspace_id` | UUID | Foreign key to workspaces |
| `file_path` | VARCHAR(500) | Relative path within chart |
| `content` | TEXT | File content |
| `revision_number` | INTEGER | Auto-incrementing revision number |
| `created_at` | TIMESTAMPTZ | Revision creation timestamp |

**Constraints:**
- Foreign key: `workspace_id` references `workspaces(id)` ON DELETE CASCADE
- Unique: `(workspace_id, file_path, revision_number)`
- Check: File path validation (no leading/trailing slashes, no `..`)
- Check: `revision_number > 0`

**Indexes:**
- `idx_workspace_files_workspace_id` - Fast workspace file lookups
- `idx_workspace_files_path` - Fast file path lookups
- `idx_workspace_files_revision` - Fast latest revision queries

#### `workspace_chat`
Stores conversation history between user and AI assistant.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `workspace_id` | UUID | Foreign key to workspaces |
| `role` | VARCHAR(20) | Message role ('user' \| 'assistant' \| 'system') |
| `content` | TEXT | Message content |
| `tool_calls` | JSONB | AI SDK tool invocations (optional) |
| `tool_results` | JSONB | Tool execution results (optional) |
| `created_at` | TIMESTAMPTZ | Message timestamp |

**Constraints:**
- Foreign key: `workspace_id` references `workspaces(id)` ON DELETE CASCADE
- Check: `role IN ('user', 'assistant', 'system')`

**Indexes:**
- `idx_workspace_chat_workspace_id` - Fast message retrieval
- `idx_workspace_chat_created_at` - Sorted by time

### Views

#### `latest_workspace_files`
Provides latest revision of each file in all workspaces.

```sql
SELECT DISTINCT ON (workspace_id, file_path)
  id,
  workspace_id,
  file_path,
  content,
  revision_number,
  created_at
FROM workspace_files
ORDER BY workspace_id, file_path, revision_number DESC;
```

### Relationships

```
users (1) ──── (N) workspaces
                    │
                    ├─── (N) workspace_files
                    │
                    └─── (N) workspace_chat
```

- One user can have many workspaces
- One workspace belongs to one user
- One workspace can have many files (with revisions)
- One workspace can have many chat messages
- Cascade delete: Deleting a user deletes all their workspaces, files, and chats
- Cascade delete: Deleting a workspace deletes all its files and chats

## Usage

### Connection Pool

The database module uses a singleton connection pool:

```typescript
import { query, queryOne, queryMany, transaction } from "@/lib/data/db";

// Simple query
const result = await query("SELECT * FROM users WHERE id = $1", [userId]);

// Query expecting single result
const user = await queryOne<User>("SELECT * FROM users WHERE email = $1", [email]);

// Query expecting multiple results
const workspaces = await queryMany<Workspace>(
  "SELECT * FROM workspaces WHERE user_id = $1",
  [userId]
);

// Transaction
await transaction(async (client) => {
  await client.query("INSERT INTO workspaces ...");
  await client.query("INSERT INTO workspace_files ...");
});
```

### Query Helpers

Domain-specific query functions are available in `lib/data/queries.ts`:

```typescript
import {
  findUserByEmail,
  createWorkspace,
  findLatestWorkspaceFiles,
  createChatMessage,
} from "@/lib/data/queries";

// Find user
const user = await findUserByEmail("sarah@example.com");

// Create workspace
const workspace = await createWorkspace({
  user_id: user.id,
  name: "my-helm-chart",
  description: "Production Helm chart",
});

// Get latest files
const files = await findLatestWorkspaceFiles(workspace.id);

// Add chat message
await createChatMessage({
  workspace_id: workspace.id,
  role: "user",
  content: "Create a deployment",
});
```

### Type Definitions

All database entities have TypeScript types in `lib/types/database.ts`:

```typescript
import type { User, Workspace, WorkspaceFile } from "@/lib/types/database";
```

## Migrations

### Running Migrations

```bash
# Run all pending migrations
npm run db:migrate

# Check migration status
node db/migrate.js status
```

### Creating a New Migration

1. Create a new SQL file in `db/migrations/` with naming convention:
   ```
   NNN_description.sql
   ```
   Example: `002_add_user_settings.sql`

2. Write your SQL (CREATE TABLE, ALTER TABLE, etc.)

3. Run migrations:
   ```bash
   npm run db:migrate
   ```

**Important:**
- Migrations are run in alphabetical order
- Each migration runs in a transaction (auto-rollback on error)
- Applied migrations are tracked in `schema_migrations` table
- Never modify a migration that has been applied

### Migration Tracking

The `schema_migrations` table tracks which migrations have been applied:

| Column | Type |
|--------|------|
| `id` | SERIAL |
| `migration_name` | VARCHAR(255) |
| `applied_at` | TIMESTAMPTZ |

## Seeding

Populate the database with test data:

```bash
npm run db:seed
```

This creates:
- 2 test users (sarah@example.com, marcus@example.com)
- 3 workspaces
- Sample Helm chart files
- Sample chat messages

**Warning:** `db:seed` truncates all tables first.

## Testing

### Test Utilities

Use `lib/data/test-utils.ts` for testing:

```typescript
import {
  createTestUser,
  createTestWorkspace,
  createCompleteTestWorkspace,
  cleanupAllTestData,
} from "@/lib/data/test-utils";

// Setup
const user = await createTestUser();
const workspace = await createTestWorkspace(user.id);

// Or create complete test data
const { user, workspace, files, chatMessages } = await createCompleteTestWorkspace();

// Cleanup
await cleanupAllTestData();
```

### Test Database

For testing, use a separate database:

```bash
# .env.test
DATABASE_URL=postgresql://user:password@localhost:5432/chartsmith_test
```

Run migrations on test database before running tests.

## Health Checks

### Basic Health Check

```typescript
import { isHealthy } from "@/lib/data/health";

const healthy = await isHealthy();
```

### Detailed Health Check

```typescript
import { performHealthCheck } from "@/lib/data/health";

const health = await performHealthCheck();
console.log(health.overall); // "healthy" | "degraded" | "unhealthy"
console.log(health.checks);
console.log(health.poolStats);
```

Health checks verify:
- Database connectivity
- Query performance
- Connection pool health
- Table existence
- Migration status

## Best Practices

### 1. Always Use Parameterized Queries

```typescript
// ✅ Good - prevents SQL injection
await query("SELECT * FROM users WHERE email = $1", [email]);

// ❌ Bad - SQL injection vulnerability
await query(`SELECT * FROM users WHERE email = '${email}'`);
```

### 2. Use Transactions for Multi-Step Operations

```typescript
await transaction(async (client) => {
  const workspace = await client.query("INSERT INTO workspaces ...");
  await client.query("INSERT INTO workspace_files ...");
  await client.query("INSERT INTO workspace_chat ...");
});
```

### 3. Handle Errors Gracefully

```typescript
try {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new AppError("User not found", "USER_NOT_FOUND", 404);
  }
} catch (error) {
  logger.error("Failed to find user", error);
  throw error;
}
```

### 4. Use Query Helpers

Prefer domain-specific query helpers over raw queries:

```typescript
// ✅ Good
const workspace = await findWorkspaceById(id);

// ❌ Less maintainable
const result = await query("SELECT * FROM workspaces WHERE id = $1", [id]);
```

### 5. Leverage Views for Complex Queries

Use the `latest_workspace_files` view instead of complex window functions:

```typescript
// ✅ Good
const files = await findLatestWorkspaceFiles(workspaceId);

// ❌ More complex
const files = await query(`
  SELECT DISTINCT ON (workspace_id, file_path) *
  FROM workspace_files
  WHERE workspace_id = $1
  ORDER BY workspace_id, file_path, revision_number DESC
`, [workspaceId]);
```

### 6. Close Connections in Tests

```typescript
import { closePool } from "@/lib/data/db";

afterAll(async () => {
  await closePool();
});
```

## Performance

### Connection Pooling

Default pool configuration:
- Max connections: 20
- Idle timeout: 30 seconds
- Connection timeout: 5 seconds

Adjust via environment variables:
```bash
DATABASE_POOL_MAX=20
DATABASE_IDLE_TIMEOUT=30000
DATABASE_CONNECTION_TIMEOUT=5000
```

### Indexes

All critical query paths have indexes:
- User lookups by email and provider
- Workspace lookups by user
- File lookups by workspace and path
- Chat message retrieval by workspace

### Query Performance

Monitor slow queries in development:
```typescript
// Logs query duration automatically
const result = await query("SELECT ...");
```

## Backup Strategy

See: [Database Backup Strategy](./BACKUP.md)

## Troubleshooting

### Connection Errors

**Error:** `connection refused`
- Ensure PostgreSQL is running: `docker-compose up db`
- Check `DATABASE_URL` in `.env.local`

**Error:** `too many connections`
- Reduce `DATABASE_POOL_MAX`
- Check for connection leaks (unreleased clients)

### Migration Errors

**Error:** `migration already applied`
- Check `schema_migrations` table
- Do not modify applied migrations

**Error:** `syntax error in migration`
- Test SQL in PostgreSQL client first
- Check for unterminated statements

### Performance Issues

- Check pool stats: `getPoolStats()`
- Run health check: `performHealthCheck()`
- Add indexes for slow queries
- Consider connection pooling settings
