/**
 * Database setup verification script
 * Tests database connection, schema, and basic operations
 *
 * Usage:
 *   node db/verify.js
 */

const { Pool } = require("pg");
const path = require("path");

// Load environment variables
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Test results tracker
const results = {
  passed: 0,
  failed: 0,
  tests: [],
};

/**
 * Test helper function
 */
async function test(name, fn) {
  try {
    await fn();
    results.passed++;
    results.tests.push({ name, status: "✓ PASS" });
    console.log(`✓ ${name}`);
  } catch (error) {
    results.failed++;
    results.tests.push({ name, status: "✗ FAIL", error: error.message });
    console.error(`✗ ${name}`);
    console.error(`  Error: ${error.message}`);
  }
}

/**
 * Run all verification tests
 */
async function verify() {
  console.log("Starting database verification...\n");

  // Test 1: Database connectivity
  await test("Database connection", async () => {
    const result = await pool.query("SELECT 1 AS health");
    if (result.rows[0].health !== 1) {
      throw new Error("Health check failed");
    }
  });

  // Test 2: PostgreSQL version
  await test("PostgreSQL version check", async () => {
    const result = await pool.query("SHOW server_version");
    const version = result.rows[0].server_version;
    console.log(`  PostgreSQL version: ${version}`);

    const majorVersion = parseInt(version.split(".")[0]);
    if (majorVersion < 15) {
      throw new Error(`PostgreSQL 15+ required, found ${version}`);
    }
  });

  // Test 3: UUID extension
  await test("UUID extension installed", async () => {
    const result = await pool.query(
      "SELECT COUNT(*) AS count FROM pg_extension WHERE extname = 'uuid-ossp'"
    );
    if (parseInt(result.rows[0].count) === 0) {
      throw new Error("uuid-ossp extension not installed");
    }
  });

  // Test 4: Required tables exist
  await test("Required tables exist", async () => {
    const requiredTables = ["users", "workspaces", "workspace_files", "workspace_chat"];

    const result = await pool.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
       AND table_type = 'BASE TABLE'
       AND table_name = ANY($1)`,
      [requiredTables]
    );

    const existingTables = result.rows.map((row) => row.table_name);
    const missingTables = requiredTables.filter((table) => !existingTables.includes(table));

    if (missingTables.length > 0) {
      throw new Error(`Missing tables: ${missingTables.join(", ")}`);
    }
  });

  // Test 5: Migrations tracking table
  await test("Migrations table exists", async () => {
    const result = await pool.query(
      `SELECT EXISTS (
         SELECT FROM information_schema.tables
         WHERE table_schema = 'public'
         AND table_name = 'schema_migrations'
       ) AS exists`
    );

    if (!result.rows[0].exists) {
      throw new Error("schema_migrations table does not exist");
    }
  });

  // Test 6: Migrations applied
  await test("Migrations applied", async () => {
    const result = await pool.query("SELECT COUNT(*) AS count FROM schema_migrations");
    const migrationCount = parseInt(result.rows[0].count);

    if (migrationCount === 0) {
      throw new Error("No migrations applied - run: npm run db:migrate");
    }

    console.log(`  Applied migrations: ${migrationCount}`);
  });

  // Test 7: View exists
  await test("Views created", async () => {
    const result = await pool.query(
      `SELECT EXISTS (
         SELECT FROM information_schema.views
         WHERE table_schema = 'public'
         AND table_name = 'latest_workspace_files'
       ) AS exists`
    );

    if (!result.rows[0].exists) {
      throw new Error("latest_workspace_files view does not exist");
    }
  });

  // Test 8: Indexes exist
  await test("Critical indexes exist", async () => {
    const requiredIndexes = [
      "idx_users_email",
      "idx_workspaces_user_id",
      "idx_workspace_files_workspace_id",
      "idx_workspace_chat_workspace_id",
    ];

    const result = await pool.query(
      `SELECT indexname
       FROM pg_indexes
       WHERE schemaname = 'public'
       AND indexname = ANY($1)`,
      [requiredIndexes]
    );

    const existingIndexes = result.rows.map((row) => row.indexname);
    const missingIndexes = requiredIndexes.filter((index) => !existingIndexes.includes(index));

    if (missingIndexes.length > 0) {
      throw new Error(`Missing indexes: ${missingIndexes.join(", ")}`);
    }
  });

  // Test 9: Basic insert and query
  await test("Insert and query operations", async () => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Insert test user
      const userResult = await client.query(
        `INSERT INTO users (email, name, provider, provider_id)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        ["verify-test@example.com", "Verify Test", "google", "verify-test-123"]
      );

      const userId = userResult.rows[0].id;

      // Insert test workspace
      const workspaceResult = await client.query(
        `INSERT INTO workspaces (user_id, name, description)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [userId, "verify-test-workspace", "Test workspace"]
      );

      const workspaceId = workspaceResult.rows[0].id;

      // Insert test file
      await client.query(
        `INSERT INTO workspace_files (workspace_id, file_path, content, revision_number)
         VALUES ($1, $2, $3, $4)`,
        [workspaceId, "test.yaml", "test: true", 1]
      );

      // Insert test chat
      await client.query(
        `INSERT INTO workspace_chat (workspace_id, role, content)
         VALUES ($1, $2, $3)`,
        [workspaceId, "user", "test message"]
      );

      // Query data back
      const queryResult = await client.query(
        "SELECT COUNT(*) AS count FROM workspaces WHERE user_id = $1",
        [userId]
      );

      if (parseInt(queryResult.rows[0].count) !== 1) {
        throw new Error("Query verification failed");
      }

      await client.query("ROLLBACK");
    } finally {
      client.release();
    }
  });

  // Test 10: Triggers work
  await test("Triggers functioning", async () => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Insert user
      const insertResult = await client.query(
        `INSERT INTO users (email, name, provider, provider_id)
         VALUES ($1, $2, $3, $4)
         RETURNING created_at, updated_at`,
        ["trigger-test@example.com", "Trigger Test", "google", "trigger-test-123"]
      );

      const createdAt = insertResult.rows[0].created_at;
      const updatedAtBefore = insertResult.rows[0].updated_at;

      // Wait a moment
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Update user
      const updateResult = await client.query(
        `UPDATE users SET name = $1 WHERE email = $2 RETURNING updated_at`,
        ["Trigger Test Updated", "trigger-test@example.com"]
      );

      const updatedAtAfter = updateResult.rows[0].updated_at;

      // Verify trigger updated the timestamp
      if (updatedAtAfter <= updatedAtBefore) {
        throw new Error("updated_at trigger did not fire");
      }

      await client.query("ROLLBACK");
    } finally {
      client.release();
    }
  });

  // Test 11: Connection pool stats
  await test("Connection pool functioning", async () => {
    if (pool.totalCount === undefined) {
      throw new Error("Pool stats not available");
    }

    console.log(`  Total connections: ${pool.totalCount}`);
    console.log(`  Idle connections: ${pool.idleCount}`);
    console.log(`  Waiting requests: ${pool.waitingCount}`);
  });

  // Test 12: Sample data exists (if seeded)
  await test("Sample data check (optional)", async () => {
    const result = await pool.query("SELECT COUNT(*) AS count FROM users");
    const userCount = parseInt(result.rows[0].count);

    if (userCount === 0) {
      console.log("  No sample data found (run: npm run db:seed)");
    } else {
      console.log(`  Found ${userCount} users in database`);
    }
  });

  console.log("\n" + "=".repeat(50));
  console.log(`Tests passed: ${results.passed}`);
  console.log(`Tests failed: ${results.failed}`);
  console.log("=".repeat(50));

  if (results.failed > 0) {
    console.log("\n❌ Database verification FAILED");
    console.log("\nTroubleshooting:");
    console.log("1. Ensure PostgreSQL is running: docker-compose up db");
    console.log("2. Run migrations: npm run db:migrate");
    console.log("3. Check DATABASE_URL in .env.local");
    console.log("4. See db/README.md for more help");
    process.exit(1);
  } else {
    console.log("\n✅ Database verification PASSED");
    console.log("\nDatabase is ready for development!");
    console.log("\nNext steps:");
    console.log("- Run seed data: npm run db:seed");
    console.log("- Start application: npm run dev");
    process.exit(0);
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    await verify();
  } catch (error) {
    console.error("\n❌ Verification error:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
