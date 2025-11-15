# Task Chunk 02: Database Infrastructure

## Overview

Design and implement the PostgreSQL database schema, migration system, and data access layer for Chartsmith.

## Dependencies

- Chunk 01: Project Setup must be completed
- PostgreSQL 15+ installed or Docker container running

## Related Chunks

- Feeds into: 03-Authentication, 04-Workspace Foundation
- Reference: _docs/architecture.md (Database Schema section)

## Tasks

### 2.1 Database Schema Design

**Description**: Create the complete database schema SQL

**Steps**:
1. Create db/schema.sql with all tables from architecture.md
2. Include tables:
   - users
   - workspaces
   - workspace_files
   - workspace_chat
3. Add indexes for performance
4. Add foreign key constraints
5. Add triggers for updated_at timestamps

**SQL Template**:
```sql
-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgvector";

-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255),
  avatar_url TEXT
);

-- Workspaces table
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  current_revision_number INTEGER NOT NULL DEFAULT 0
);

-- Workspace files table
CREATE TABLE workspace_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  file_path VARCHAR(512) NOT NULL,
  content TEXT NOT NULL,
  revision_number INTEGER NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, file_path, revision_number)
);

-- Workspace chat table
CREATE TABLE workspace_chat (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  sent_by VARCHAR(50) NOT NULL, -- 'user' or 'assistant'
  prompt TEXT NOT NULL,
  response TEXT,
  is_canceled BOOLEAN NOT NULL DEFAULT FALSE,
  is_intent_complete BOOLEAN NOT NULL DEFAULT FALSE,
  revision_number INTEGER,
  response_render_id UUID,
  response_plan_id UUID,
  response_conversion_id UUID,
  response_rollback_to_revision_number INTEGER
);

-- Indexes
CREATE INDEX idx_workspaces_user ON workspaces(user_id);
CREATE INDEX idx_workspace_files_workspace_revision
  ON workspace_files(workspace_id, revision_number);
CREATE INDEX idx_workspace_chat_workspace
  ON workspace_chat(workspace_id, created_at);

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

**Acceptance Criteria**:
- [ ] schema.sql file created
- [ ] All tables defined
- [ ] Indexes added for common queries
- [ ] Foreign keys properly defined
- [ ] Triggers for timestamps work

### 2.2 Database Connection Module

**Description**: Create reusable database connection utility

**Steps**:
1. Create lib/data/db.ts:
   ```typescript
   import { Pool, PoolClient } from "pg";
   import { logger } from "@/lib/utils/logger";

   let pool: Pool | null = null;

   export function getDB(connectionString: string): Pool {
     if (!pool) {
       pool = new Pool({
         connectionString,
         max: 20,
         idleTimeoutMillis: 30000,
         connectionTimeoutMillis: 2000,
       });

       pool.on("error", (err) => {
         logger.error("Unexpected database error", err);
       });
     }

     return pool;
   }

   export async function query<T = any>(
     text: string,
     params?: any[]
   ): Promise<T[]> {
     const db = getDB(process.env.DATABASE_URL!);
     const result = await db.query(text, params);
     return result.rows;
   }

   export async function transaction<T>(
     callback: (client: PoolClient) => Promise<T>
   ): Promise<T> {
     const db = getDB(process.env.DATABASE_URL!);
     const client = await db.connect();

     try {
       await client.query("BEGIN");
       const result = await callback(client);
       await client.query("COMMIT");
       return result;
     } catch (error) {
       await client.query("ROLLBACK");
       throw error;
     } finally {
       client.release();
     }
   }
   ```

**Acceptance Criteria**:
- [ ] Database connection module created
- [ ] Connection pooling configured
- [ ] Transaction support implemented
- [ ] Error handling in place
- [ ] Environment variable validation

### 2.3 Migration System

**Description**: Create database migration utilities

**Steps**:
1. Create db/migrate.js:
   ```javascript
   const { Client } = require("pg");
   const fs = require("fs");
   const path = require("path");

   async function migrate() {
     const client = new Client({
       connectionString: process.env.DATABASE_URL,
     });

     try {
       await client.connect();

       // Create migrations table
       await client.query(`
         CREATE TABLE IF NOT EXISTS migrations (
           id SERIAL PRIMARY KEY,
           name VARCHAR(255) NOT NULL UNIQUE,
           executed_at TIMESTAMP NOT NULL DEFAULT NOW()
         )
       `);

       // Get executed migrations
       const result = await client.query(
         "SELECT name FROM migrations ORDER BY id"
       );
       const executed = result.rows.map(row => row.name);

       // Get migration files
       const migrationsDir = path.join(__dirname, "migrations");
       const files = fs.readdirSync(migrationsDir).sort();

       // Execute pending migrations
       for (const file of files) {
         if (!executed.includes(file)) {
           console.log(`Executing migration: ${file}`);
           const sql = fs.readFileSync(
             path.join(migrationsDir, file),
             "utf8"
           );

           await client.query("BEGIN");
           try {
             await client.query(sql);
             await client.query(
               "INSERT INTO migrations (name) VALUES ($1)",
               [file]
             );
             await client.query("COMMIT");
             console.log(`Migration ${file} completed`);
           } catch (error) {
             await client.query("ROLLBACK");
             throw error;
           }
         }
       }

       console.log("All migrations completed");
     } finally {
       await client.end();
     }
   }

   migrate().catch(console.error);
   ```

2. Create db/migrations/001_initial_schema.sql with schema from 2.1

**Acceptance Criteria**:
- [ ] Migration script created
- [ ] Migrations table created
- [ ] Migration execution works
- [ ] Rollback on error works
- [ ] Migration tracking functional

### 2.4 Seed Data Script

**Description**: Create database seeding for development

**Steps**:
1. Create db/seed.sql:
   ```sql
   -- Insert test user
   INSERT INTO users (id, email, name)
   VALUES ('00000000-0000-0000-0000-000000000001', 'test@example.com', 'Test User')
   ON CONFLICT (email) DO NOTHING;

   -- Insert test workspace
   INSERT INTO workspaces (id, user_id, name, description)
   VALUES (
     '00000000-0000-0000-0000-000000000002',
     '00000000-0000-0000-0000-000000000001',
     'Example Chart',
     'A sample Helm chart workspace'
   )
   ON CONFLICT (id) DO NOTHING;

   -- Insert sample files
   INSERT INTO workspace_files (workspace_id, file_path, content, revision_number)
   VALUES
   (
     '00000000-0000-0000-0000-000000000002',
     'Chart.yaml',
     'apiVersion: v2
name: example
version: 0.1.0',
     0
   ),
   (
     '00000000-0000-0000-0000-000000000002',
     'values.yaml',
     'replicaCount: 1
image:
  repository: nginx
  tag: latest',
     0
   )
   ON CONFLICT (workspace_id, file_path, revision_number) DO NOTHING;
   ```

2. Create db/seed.js to execute seed.sql

**Acceptance Criteria**:
- [ ] Seed script created
- [ ] Test data defined
- [ ] Script is idempotent
- [ ] Useful for development
- [ ] Does not affect production

### 2.5 Database Parameter Store

**Description**: Create secure parameter management

**Steps**:
1. Create lib/data/param.ts:
   ```typescript
   const params: Record<string, string> = {};

   export async function getParam(key: string): Promise<string> {
     // Check cache
     if (params[key]) {
       return params[key];
     }

     // Check environment variables
     const envValue = process.env[key];
     if (!envValue) {
       throw new Error(`Missing required parameter: ${key}`);
     }

     params[key] = envValue;
     return envValue;
   }

   export function setParam(key: string, value: string): void {
     params[key] = value;
   }
   ```

**Acceptance Criteria**:
- [ ] Parameter module created
- [ ] Environment variable fallback
- [ ] Caching implemented
- [ ] Error handling for missing params
- [ ] TypeScript types defined

### 2.6 Type Definitions

**Description**: Create TypeScript types for database entities

**Steps**:
1. Create lib/types/database.ts:
   ```typescript
   export interface User {
     id: string;
     created_at: Date;
     updated_at: Date;
     email: string;
     name: string | null;
     avatar_url: string | null;
   }

   export interface Workspace {
     id: string;
     created_at: Date;
     updated_at: Date;
     user_id: string;
     name: string;
     description: string | null;
     current_revision_number: number;
   }

   export interface WorkspaceFile {
     id: string;
     workspace_id: string;
     file_path: string;
     content: string;
     revision_number: number;
     created_at: Date;
   }

   export interface WorkspaceChat {
     id: string;
     workspace_id: string;
     created_at: Date;
     sent_by: "user" | "assistant";
     prompt: string;
     response: string | null;
     is_canceled: boolean;
     is_intent_complete: boolean;
     revision_number: number | null;
     response_render_id: string | null;
     response_plan_id: string | null;
     response_conversion_id: string | null;
     response_rollback_to_revision_number: number | null;
   }
   ```

**Acceptance Criteria**:
- [ ] All table types defined
- [ ] Types match database schema
- [ ] Nullable fields properly typed
- [ ] Dates typed as Date
- [ ] Types exported

### 2.7 Database Health Check

**Description**: Create database connection health check

**Steps**:
1. Create lib/data/health.ts:
   ```typescript
   import { getDB } from "./db";
   import { logger } from "@/lib/utils/logger";

   export async function checkDatabaseHealth(): Promise<boolean> {
     try {
       const db = getDB(process.env.DATABASE_URL!);
       await db.query("SELECT 1");
       return true;
     } catch (error) {
       logger.error("Database health check failed", error);
       return false;
     }
   }

   export async function getDatabaseInfo(): Promise<{
     connected: boolean;
     version?: string;
   }> {
     try {
       const db = getDB(process.env.DATABASE_URL!);
       const result = await db.query("SELECT version()");
       return {
         connected: true,
         version: result.rows[0].version,
       };
     } catch (error) {
       logger.error("Failed to get database info", error);
       return { connected: false };
     }
   }
   ```

2. Create app/api/health/route.ts:
   ```typescript
   import { NextResponse } from "next/server";
   import { checkDatabaseHealth, getDatabaseInfo } from "@/lib/data/health";

   export async function GET() {
     const dbInfo = await getDatabaseInfo();

     return NextResponse.json({
       status: dbInfo.connected ? "healthy" : "unhealthy",
       database: dbInfo,
     });
   }
   ```

**Acceptance Criteria**:
- [ ] Health check function created
- [ ] API endpoint responds correctly
- [ ] Connection failures handled gracefully
- [ ] Returns useful diagnostic info
- [ ] Can be used in monitoring

### 2.8 Database Testing Utilities

**Description**: Create utilities for testing with database

**Steps**:
1. Create lib/data/test-utils.ts:
   ```typescript
   import { Pool } from "pg";

   let testPool: Pool | null = null;

   export function getTestDB(): Pool {
     if (!testPool) {
       testPool = new Pool({
         connectionString: process.env.TEST_DATABASE_URL,
       });
     }
     return testPool;
   }

   export async function clearDatabase(): Promise<void> {
     const db = getTestDB();
     await db.query("TRUNCATE users, workspaces, workspace_files, workspace_chat CASCADE");
   }

   export async function closeTestDB(): Promise<void> {
     if (testPool) {
       await testPool.end();
       testPool = null;
     }
   }
   ```

**Acceptance Criteria**:
- [ ] Test database utilities created
- [ ] Separate test database used
- [ ] Database clearing works
- [ ] Connection cleanup works
- [ ] Safe for test environment only

### 2.9 Query Helpers

**Description**: Create common query patterns

**Steps**:
1. Create lib/data/query-helpers.ts:
   ```typescript
   import { query } from "./db";

   export async function findById<T>(
     table: string,
     id: string
   ): Promise<T | null> {
     const results = await query<T>(
       `SELECT * FROM ${table} WHERE id = $1`,
       [id]
     );
     return results[0] || null;
   }

   export async function findMany<T>(
     table: string,
     where: Record<string, any>
   ): Promise<T[]> {
     const keys = Object.keys(where);
     const values = Object.values(where);
     const conditions = keys.map((key, i) => `${key} = $${i + 1}`).join(" AND ");

     return query<T>(`SELECT * FROM ${table} WHERE ${conditions}`, values);
   }

   export async function insertOne<T>(
     table: string,
     data: Record<string, any>
   ): Promise<T> {
     const keys = Object.keys(data);
     const values = Object.values(data);
     const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");
     const columns = keys.join(", ");

     const results = await query<T>(
       `INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING *`,
       values
     );
     return results[0];
   }

   export async function updateOne<T>(
     table: string,
     id: string,
     data: Record<string, any>
   ): Promise<T | null> {
     const keys = Object.keys(data);
     const values = Object.values(data);
     const setClause = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");

     const results = await query<T>(
       `UPDATE ${table} SET ${setClause} WHERE id = $${keys.length + 1} RETURNING *`,
       [...values, id]
     );
     return results[0] || null;
   }

   export async function deleteOne(table: string, id: string): Promise<boolean> {
     const results = await query(
       `DELETE FROM ${table} WHERE id = $1 RETURNING id`,
       [id]
     );
     return results.length > 0;
   }
   ```

**Acceptance Criteria**:
- [ ] CRUD helpers created
- [ ] Type-safe implementations
- [ ] SQL injection protected
- [ ] Error handling included
- [ ] Reusable across models

### 2.10 Database Documentation

**Description**: Document database schema and usage

**Steps**:
1. Create db/README.md explaining:
   - Schema design decisions
   - How to run migrations
   - How to seed data
   - Connection string format
   - Backup and restore procedures

**Acceptance Criteria**:
- [ ] Documentation created
- [ ] All procedures documented
- [ ] Examples provided
- [ ] Clear and accurate
- [ ] Kept up to date

### 2.11 Verify Database Setup

**Description**: Test all database functionality

**Steps**:
1. Run migrations: `npm run db:migrate`
2. Verify schema created correctly
3. Run seed script: `npm run db:seed`
4. Verify test data inserted
5. Test health check endpoint
6. Verify connection pooling works

**Acceptance Criteria**:
- [ ] Migrations execute successfully
- [ ] Schema matches design
- [ ] Seed data populates
- [ ] Health check passes
- [ ] No connection leaks
- [ ] Performance acceptable

### 2.12 Database Backup Strategy

**Description**: Plan and document backup procedures

**Steps**:
1. Create db/backup.sh:
   ```bash
   #!/bin/bash
   TIMESTAMP=$(date +%Y%m%d_%H%M%S)
   BACKUP_FILE="backup_${TIMESTAMP}.sql"

   pg_dump $DATABASE_URL > $BACKUP_FILE
   echo "Backup created: $BACKUP_FILE"
   ```

2. Create db/restore.sh:
   ```bash
   #!/bin/bash
   if [ -z "$1" ]; then
     echo "Usage: ./restore.sh <backup_file>"
     exit 1
   fi

   psql $DATABASE_URL < $1
   echo "Database restored from $1"
   ```

**Acceptance Criteria**:
- [ ] Backup script created
- [ ] Restore script created
- [ ] Scripts tested
- [ ] Documented in README
- [ ] Scheduled backups planned

## Completion Checklist

- [ ] All 12 tasks completed
- [ ] Database schema deployed
- [ ] Migrations working
- [ ] Connection utilities functional
- [ ] Documentation complete
- [ ] Ready for application development

## Estimated Duration

2-3 days

## Notes

- Test migrations on a separate database first
- Keep production credentials secure
- Monitor connection pool usage
- Plan for database growth and scaling
- Consider read replicas for future scaling
