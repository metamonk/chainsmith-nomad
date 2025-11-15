/**
 * Database health check utilities
 * Provides comprehensive health monitoring for the database
 */

import { query, getPoolStats } from "@/lib/data/db";
import { logger } from "@/lib/utils/logger";
import type { DatabaseHealth, PoolStats } from "@/lib/types/database";

/**
 * Detailed health check result
 */
export interface DetailedHealthCheck {
  overall: "healthy" | "degraded" | "unhealthy";
  checks: {
    connectivity: DatabaseHealth;
    queryPerformance: DatabaseHealth;
    poolHealth: DatabaseHealth;
    tablesExist: DatabaseHealth;
    migrationsApplied: DatabaseHealth;
  };
  poolStats: PoolStats | null;
  timestamp: Date;
}

/**
 * Check basic database connectivity
 */
async function checkConnectivity(): Promise<DatabaseHealth> {
  const start = Date.now();

  try {
    const result = await query("SELECT 1 AS health");
    const latency_ms = Date.now() - start;

    if (result.rows[0]?.health === 1) {
      return { healthy: true, latency_ms };
    }

    return {
      healthy: false,
      error: "Unexpected query result",
    };
  } catch (error) {
    logger.error("Database connectivity check failed", error);
    return {
      healthy: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Check query performance
 * Tests if queries are responding within acceptable time
 */
async function checkQueryPerformance(): Promise<DatabaseHealth> {
  const start = Date.now();
  const PERFORMANCE_THRESHOLD_MS = 1000; // 1 second

  try {
    // Run a simple query that touches the database
    await query("SELECT COUNT(*) FROM users");
    const latency_ms = Date.now() - start;

    if (latency_ms > PERFORMANCE_THRESHOLD_MS) {
      return {
        healthy: false,
        latency_ms,
        error: `Query took ${latency_ms}ms (threshold: ${PERFORMANCE_THRESHOLD_MS}ms)`,
      };
    }

    return { healthy: true, latency_ms };
  } catch (error) {
    logger.error("Query performance check failed", error);
    return {
      healthy: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Check connection pool health
 */
async function checkPoolHealth(): Promise<DatabaseHealth> {
  try {
    const stats = getPoolStats();

    if (!stats) {
      return {
        healthy: false,
        error: "Pool not initialized",
      };
    }

    // Check if pool is exhausted (all connections in use, requests waiting)
    const poolExhausted = stats.idleCount === 0 && stats.waitingCount > 0;

    if (poolExhausted) {
      return {
        healthy: false,
        error: `Pool exhausted: ${stats.totalCount} total, ${stats.idleCount} idle, ${stats.waitingCount} waiting`,
      };
    }

    return { healthy: true };
  } catch (error) {
    logger.error("Pool health check failed", error);
    return {
      healthy: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Check if required tables exist
 */
async function checkTablesExist(): Promise<DatabaseHealth> {
  const requiredTables = ["users", "workspaces", "workspace_files", "workspace_chat"];

  try {
    const result = await query(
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
      return {
        healthy: false,
        error: `Missing tables: ${missingTables.join(", ")}`,
      };
    }

    return { healthy: true };
  } catch (error) {
    logger.error("Table existence check failed", error);
    return {
      healthy: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Check if migrations have been applied
 */
async function checkMigrationsApplied(): Promise<DatabaseHealth> {
  try {
    // Check if schema_migrations table exists
    const tableExists = await query(
      `SELECT EXISTS (
         SELECT FROM information_schema.tables
         WHERE table_schema = 'public'
         AND table_name = 'schema_migrations'
       ) AS exists`
    );

    if (!tableExists.rows[0]?.exists) {
      return {
        healthy: false,
        error: "Migrations table does not exist - run migrations",
      };
    }

    // Check if at least one migration has been applied
    const migrationsResult = await query("SELECT COUNT(*) AS count FROM schema_migrations");
    const migrationCount = parseInt(migrationsResult.rows[0]?.count || "0", 10);

    if (migrationCount === 0) {
      return {
        healthy: false,
        error: "No migrations applied - run migrations",
      };
    }

    return { healthy: true };
  } catch (error) {
    logger.error("Migrations check failed", error);
    return {
      healthy: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Perform comprehensive health check
 */
export async function performHealthCheck(): Promise<DetailedHealthCheck> {
  const [connectivity, queryPerformance, poolHealth, tablesExist, migrationsApplied] =
    await Promise.all([
      checkConnectivity(),
      checkQueryPerformance(),
      checkPoolHealth(),
      checkTablesExist(),
      checkMigrationsApplied(),
    ]);

  const checks = {
    connectivity,
    queryPerformance,
    poolHealth,
    tablesExist,
    migrationsApplied,
  };

  // Determine overall health
  const allHealthy = Object.values(checks).every((check) => check.healthy);
  const anyUnhealthy = Object.values(checks).some((check) => !check.healthy);

  let overall: "healthy" | "degraded" | "unhealthy";
  if (allHealthy) {
    overall = "healthy";
  } else if (anyUnhealthy && connectivity.healthy) {
    overall = "degraded";
  } else {
    overall = "unhealthy";
  }

  return {
    overall,
    checks,
    poolStats: getPoolStats(),
    timestamp: new Date(),
  };
}

/**
 * Simple health check for API endpoints
 * Returns true if database is operational
 */
export async function isHealthy(): Promise<boolean> {
  const connectivity = await checkConnectivity();
  return connectivity.healthy;
}

/**
 * Get health status as HTTP status code
 * 200 = healthy, 503 = degraded/unhealthy
 */
export async function getHealthStatusCode(): Promise<number> {
  const health = await performHealthCheck();
  return health.overall === "healthy" ? 200 : 503;
}
