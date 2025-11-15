# Database Quick Start Guide

This guide will help you set up and verify the Chartsmith database in under 5 minutes.

## Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ installed
- npm installed

## Step-by-Step Setup

### 1. Start PostgreSQL

From the project root directory:

```bash
cd /Users/zeno/Projects/nomad/chartsmith
docker-compose up -d db
```

Verify PostgreSQL is running:

```bash
docker-compose ps
```

You should see the `db` service running on port 5432.

### 2. Configure Environment

The `.env.local` file is already configured with the correct database URL:

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/chartsmith
```

### 3. Run Migrations

From the `chartsmith-app` directory:

```bash
cd chartsmith-app
npm run db:migrate
```

You should see:

```
Starting database migrations...

✓ Migrations table ready

Found 1 pending migration(s):

  - 001_initial_schema.sql

✓ Applied migration: 001_initial_schema.sql

✓ All migrations completed successfully!
```

### 4. Verify Setup

Run the verification script:

```bash
npm run db:verify
```

You should see all tests pass:

```
Starting database verification...

✓ Database connection
✓ PostgreSQL version check
✓ UUID extension installed
✓ Required tables exist
✓ Migrations table exists
✓ Migrations applied
✓ Views created
✓ Critical indexes exist
✓ Insert and query operations
✓ Triggers functioning
✓ Connection pool functioning
✓ Sample data check (optional)

==================================================
Tests passed: 12
Tests failed: 0
==================================================

✅ Database verification PASSED
```

### 5. Seed Sample Data (Optional)

To populate the database with test data:

```bash
npm run db:seed
```

This creates:
- 2 test users
- 3 workspaces
- Sample Helm chart files
- Sample chat messages

### 6. Connect to Database (Optional)

To connect directly to the database:

```bash
docker-compose exec db psql -U postgres -d chartsmith
```

Or use a GUI tool:
- Host: `localhost`
- Port: `5432`
- Database: `chartsmith`
- User: `postgres`
- Password: `postgres`

## Troubleshooting

### Database Connection Refused

**Error:** `connection refused` or `ECONNREFUSED`

**Solutions:**
1. Ensure Docker is running: `docker ps`
2. Start the database: `docker-compose up -d db`
3. Wait a few seconds for PostgreSQL to initialize
4. Check logs: `docker-compose logs db`

### Port 5432 Already in Use

**Error:** `port is already allocated`

**Solutions:**
1. Stop other PostgreSQL instances:
   ```bash
   # macOS
   brew services stop postgresql

   # Linux
   sudo systemctl stop postgresql
   ```

2. Or change the port in `docker-compose.yml`:
   ```yaml
   ports:
     - "5433:5432"  # Use port 5433 instead
   ```

   And update `.env.local`:
   ```bash
   DATABASE_URL=postgresql://postgres:postgres@localhost:5433/chartsmith
   ```

### Migration Failed

**Error:** Migration script fails

**Solutions:**
1. Check database is running: `docker-compose ps`
2. Verify connection: `npm run db:verify`
3. Check migration file syntax
4. Drop and recreate database:
   ```bash
   docker-compose down -v
   docker-compose up -d db
   npm run db:migrate
   ```

### Verification Failed

**Error:** `npm run db:verify` shows failed tests

**Solutions:**
1. Check which test failed (error message shows details)
2. Ensure migrations ran: `npm run db:migrate`
3. Check DATABASE_URL in `.env.local`
4. Restart database: `docker-compose restart db`

## Next Steps

After successful setup:

1. **Start Development:**
   ```bash
   npm run dev
   ```

2. **Read Documentation:**
   - [Database README](./README.md) - Comprehensive database docs
   - [Backup Strategy](./BACKUP.md) - Backup and recovery procedures

3. **Explore Database:**
   ```bash
   # View all tables
   docker-compose exec db psql -U postgres -d chartsmith -c "\dt"

   # View users
   docker-compose exec db psql -U postgres -d chartsmith -c "SELECT * FROM users;"

   # View workspaces
   docker-compose exec db psql -U postgres -d chartsmith -c "SELECT * FROM workspaces;"
   ```

## Common Commands

```bash
# Start database
docker-compose up -d db

# Stop database
docker-compose stop db

# Restart database
docker-compose restart db

# View logs
docker-compose logs -f db

# Run migrations
npm run db:migrate

# Check migration status
node db/migrate.js status

# Seed data
npm run db:seed

# Verify setup
npm run db:verify

# Connect to database
docker-compose exec db psql -U postgres -d chartsmith

# Backup database
docker-compose exec db pg_dump -U postgres chartsmith > backup.sql

# Restore database
cat backup.sql | docker-compose exec -T db psql -U postgres chartsmith
```

## Development Workflow

Typical development workflow:

```bash
# 1. Start database (once)
docker-compose up -d db

# 2. Run migrations (when schema changes)
npm run db:migrate

# 3. Seed data (optional, for testing)
npm run db:seed

# 4. Start application
npm run dev

# 5. Develop and test

# 6. Stop when done
docker-compose stop
```

## Clean Slate

To completely reset the database:

```bash
# Stop and remove database
docker-compose down -v

# Start fresh database
docker-compose up -d db

# Wait a moment for initialization
sleep 5

# Run migrations
npm run db:migrate

# Seed data (optional)
npm run db:seed

# Verify
npm run db:verify
```

## Getting Help

- Check [Database README](./README.md) for detailed documentation
- View migration status: `node db/migrate.js status`
- Run verification: `npm run db:verify`
- Check Docker logs: `docker-compose logs db`

---

**Happy coding!** 🚀
