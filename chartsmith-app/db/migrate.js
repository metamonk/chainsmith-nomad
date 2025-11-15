/**
 * Database migration runner
 * Executes SQL migration files in order
 *
 * Usage:
 *   node db/migrate.js        - Run all pending migrations
 *   node db/migrate.js status - Show migration status
 */

const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

// Load environment variables from .env.local
require("dotenv").config({ path: path.join(__dirname, "../.env.local") });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const MIGRATIONS_DIR = path.join(__dirname, "migrations");

/**
 * Create migrations tracking table if it doesn't exist
 */
async function createMigrationsTable() {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      migration_name VARCHAR(255) NOT NULL UNIQUE,
      applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    );
  `;

  await pool.query(createTableSQL);
  console.log("✓ Migrations table ready");
}

/**
 * Get list of applied migrations from database
 */
async function getAppliedMigrations() {
  const result = await pool.query(
    "SELECT migration_name FROM schema_migrations ORDER BY migration_name"
  );
  return result.rows.map((row) => row.migration_name);
}

/**
 * Get list of migration files from migrations directory
 */
function getMigrationFiles() {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    fs.mkdirSync(MIGRATIONS_DIR, { recursive: true });
    console.log("✓ Created migrations directory");
    return [];
  }

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  return files;
}

/**
 * Apply a single migration file
 */
async function applyMigration(filename) {
  const filePath = path.join(MIGRATIONS_DIR, filename);
  const sql = fs.readFileSync(filePath, "utf8");

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Execute the migration SQL
    await client.query(sql);

    // Record the migration
    await client.query(
      "INSERT INTO schema_migrations (migration_name) VALUES ($1)",
      [filename]
    );

    await client.query("COMMIT");
    console.log(`✓ Applied migration: ${filename}`);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(`✗ Failed to apply migration: ${filename}`);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Run all pending migrations
 */
async function runMigrations() {
  console.log("Starting database migrations...\n");

  await createMigrationsTable();

  const appliedMigrations = await getAppliedMigrations();
  const migrationFiles = getMigrationFiles();

  const pendingMigrations = migrationFiles.filter(
    (file) => !appliedMigrations.includes(file)
  );

  if (pendingMigrations.length === 0) {
    console.log("✓ No pending migrations. Database is up to date.");
    return;
  }

  console.log(`\nFound ${pendingMigrations.length} pending migration(s):\n`);
  pendingMigrations.forEach((file) => console.log(`  - ${file}`));
  console.log();

  for (const migration of pendingMigrations) {
    await applyMigration(migration);
  }

  console.log("\n✓ All migrations completed successfully!");
}

/**
 * Show migration status
 */
async function showStatus() {
  console.log("Migration Status:\n");

  await createMigrationsTable();

  const appliedMigrations = await getAppliedMigrations();
  const migrationFiles = getMigrationFiles();

  if (migrationFiles.length === 0) {
    console.log("No migration files found.");
    return;
  }

  const pendingMigrations = migrationFiles.filter(
    (file) => !appliedMigrations.includes(file)
  );

  console.log("Applied migrations:");
  if (appliedMigrations.length === 0) {
    console.log("  (none)");
  } else {
    appliedMigrations.forEach((name) => console.log(`  ✓ ${name}`));
  }

  console.log("\nPending migrations:");
  if (pendingMigrations.length === 0) {
    console.log("  (none)");
  } else {
    pendingMigrations.forEach((name) => console.log(`  ○ ${name}`));
  }

  console.log(`\nTotal: ${migrationFiles.length} migrations (${appliedMigrations.length} applied, ${pendingMigrations.length} pending)`);
}

/**
 * Main execution
 */
async function main() {
  const command = process.argv[2];

  try {
    if (command === "status") {
      await showStatus();
    } else {
      await runMigrations();
    }
  } catch (error) {
    console.error("\n✗ Migration error:", error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
