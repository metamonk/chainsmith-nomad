/**
 * Database connection module
 * Provides connection pooling and query utilities for PostgreSQL
 */

import { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import { logger } from "@/lib/utils/logger";
import { AppError } from "@/lib/utils/errors";

// Connection pool instance (singleton)
let pool: Pool | null = null;

/**
 * Database configuration from environment variables
 */
interface DatabaseConfig {
  connectionString: string;
  max?: number; // Maximum number of clients in the pool
  idleTimeoutMillis?: number; // How long a client can be idle before being closed
  connectionTimeoutMillis?: number; // How long to wait for a connection
}

/**
 * Get database configuration from environment
 */
function getDatabaseConfig(): DatabaseConfig {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new AppError(
      "DATABASE_URL environment variable is not set",
      "DATABASE_CONFIG_ERROR",
      500
    );
  }

  return {
    connectionString,
    max: parseInt(process.env.DATABASE_POOL_MAX || "20", 10),
    idleTimeoutMillis: parseInt(process.env.DATABASE_IDLE_TIMEOUT || "30000", 10),
    connectionTimeoutMillis: parseInt(process.env.DATABASE_CONNECTION_TIMEOUT || "5000", 10),
  };
}

/**
 * Initialize database connection pool
 * Creates a singleton pool instance
 */
export function initializePool(): Pool {
  if (pool) {
    return pool;
  }

  const config = getDatabaseConfig();

  pool = new Pool({
    connectionString: config.connectionString,
    max: config.max,
    idleTimeoutMillis: config.idleTimeoutMillis,
    connectionTimeoutMillis: config.connectionTimeoutMillis,
  });

  // Log pool errors
  pool.on("error", (err) => {
    logger.error("Unexpected error on idle database client", err);
  });

  // Log pool connection events in development
  if (process.env.NODE_ENV === "development") {
    pool.on("connect", () => {
      logger.debug("New database client connected to pool");
    });

    pool.on("remove", () => {
      logger.debug("Database client removed from pool");
    });
  }

  logger.info("Database connection pool initialized", {
    max: config.max,
    idleTimeoutMillis: config.idleTimeoutMillis,
  });

  return pool;
}

/**
 * Get the database connection pool
 * Initializes pool if not already created
 */
export function getPool(): Pool {
  if (!pool) {
    return initializePool();
  }
  return pool;
}

/**
 * Execute a query with parameterized values
 * Automatically manages connection from pool
 *
 * @param text SQL query text with $1, $2, etc. placeholders
 * @param params Array of parameter values
 * @returns Query result
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const pool = getPool();
  const start = Date.now();

  try {
    const result = await pool.query<T>(text, params);
    const duration = Date.now() - start;

    if (process.env.NODE_ENV === "development") {
      logger.debug("Executed query", { text, duration, rows: result.rowCount });
    }

    return result;
  } catch (error) {
    logger.error("Database query error", { text, params, error });
    throw new AppError(
      "Database query failed",
      "DATABASE_QUERY_ERROR",
      500
    );
  }
}

/**
 * Execute a query and return the first row (or null if no rows)
 *
 * @param text SQL query text
 * @param params Array of parameter values
 * @returns First row or null
 */
export async function queryOne<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<T | null> {
  const result = await query<T>(text, params);
  return result.rows[0] || null;
}

/**
 * Execute a query and return all rows
 *
 * @param text SQL query text
 * @param params Array of parameter values
 * @returns Array of rows
 */
export async function queryMany<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const result = await query<T>(text, params);
  return result.rows;
}

/**
 * Get a client from the pool for transaction management
 * IMPORTANT: Must call client.release() when done
 *
 * @returns PoolClient
 */
export async function getClient(): Promise<PoolClient> {
  const pool = getPool();
  try {
    const client = await pool.connect();
    return client;
  } catch (error) {
    logger.error("Failed to get database client from pool", error);
    throw new AppError(
      "Failed to connect to database",
      "DATABASE_CONNECTION_ERROR",
      500
    );
  }
}

/**
 * Execute a transaction with automatic commit/rollback
 *
 * @param callback Function that performs database operations
 * @returns Result from callback
 */
export async function transaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getClient();

  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    logger.error("Transaction rolled back due to error", error);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Check database connection health
 *
 * @returns true if database is reachable, false otherwise
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const result = await query("SELECT 1 AS health");
    return result.rows[0]?.health === 1;
  } catch (error) {
    logger.error("Database health check failed", error);
    return false;
  }
}

/**
 * Close the database connection pool
 * Should be called during graceful shutdown
 */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    logger.info("Database connection pool closed");
  }
}

/**
 * Get pool statistics (for monitoring)
 */
export function getPoolStats() {
  if (!pool) {
    return null;
  }

  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
  };
}
