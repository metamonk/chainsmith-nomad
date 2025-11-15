/**
 * Database query helper functions
 * Domain-specific queries for users, workspaces, files, and chat
 */

import { query, queryOne, queryMany } from "@/lib/data/db";
import type {
  User,
  Workspace,
  WorkspaceFile,
  WorkspaceChat,
  CreateUserInput,
  CreateWorkspaceInput,
  UpdateWorkspaceInput,
  CreateWorkspaceFileInput,
  CreateWorkspaceChatInput,
  WorkspaceWithStats,
  LatestWorkspaceFile,
} from "@/lib/types/database";

// =============================================================================
// User Queries
// =============================================================================

/**
 * Find user by email
 */
export async function findUserByEmail(email: string): Promise<User | null> {
  return queryOne<User>("SELECT * FROM users WHERE email = $1", [email]);
}

/**
 * Find user by provider and provider_id
 */
export async function findUserByProvider(
  provider: string,
  providerId: string
): Promise<User | null> {
  return queryOne<User>(
    "SELECT * FROM users WHERE provider = $1 AND provider_id = $2",
    [provider, providerId]
  );
}

/**
 * Find user by ID
 */
export async function findUserById(id: string): Promise<User | null> {
  return queryOne<User>("SELECT * FROM users WHERE id = $1", [id]);
}

/**
 * Create a new user
 */
export async function createUser(userData: CreateUserInput): Promise<User> {
  const result = await query<User>(
    `INSERT INTO users (email, name, image_url, provider, provider_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [userData.email, userData.name, userData.image_url, userData.provider, userData.provider_id]
  );
  return result.rows[0];
}

/**
 * Update user profile
 */
export async function updateUser(
  userId: string,
  updates: { name?: string; image_url?: string }
): Promise<User | null> {
  const setClauses: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (updates.name !== undefined) {
    setClauses.push(`name = $${paramIndex++}`);
    values.push(updates.name);
  }

  if (updates.image_url !== undefined) {
    setClauses.push(`image_url = $${paramIndex++}`);
    values.push(updates.image_url);
  }

  if (setClauses.length === 0) {
    return findUserById(userId);
  }

  values.push(userId);

  const result = await query<User>(
    `UPDATE users SET ${setClauses.join(", ")}, updated_at = NOW()
     WHERE id = $${paramIndex}
     RETURNING *`,
    values
  );

  return result.rows[0] || null;
}

// =============================================================================
// Workspace Queries
// =============================================================================

/**
 * Find workspace by ID
 */
export async function findWorkspaceById(id: string): Promise<Workspace | null> {
  return queryOne<Workspace>("SELECT * FROM workspaces WHERE id = $1", [id]);
}

/**
 * Find all workspaces for a user
 */
export async function findWorkspacesByUserId(userId: string): Promise<Workspace[]> {
  return queryMany<Workspace>(
    "SELECT * FROM workspaces WHERE user_id = $1 ORDER BY updated_at DESC",
    [userId]
  );
}

/**
 * Find workspaces with statistics
 */
export async function findWorkspacesWithStats(userId: string): Promise<WorkspaceWithStats[]> {
  return queryMany<WorkspaceWithStats>(
    `SELECT
       w.*,
       COUNT(DISTINCT wf.id) AS file_count,
       COUNT(DISTINCT wc.id) AS message_count
     FROM workspaces w
     LEFT JOIN workspace_files wf ON w.id = wf.workspace_id
     LEFT JOIN workspace_chat wc ON w.id = wc.workspace_id
     WHERE w.user_id = $1
     GROUP BY w.id
     ORDER BY w.updated_at DESC`,
    [userId]
  );
}

/**
 * Create a new workspace
 */
export async function createWorkspace(workspaceData: CreateWorkspaceInput): Promise<Workspace> {
  const result = await query<Workspace>(
    `INSERT INTO workspaces (user_id, name, description)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [workspaceData.user_id, workspaceData.name, workspaceData.description]
  );
  return result.rows[0];
}

/**
 * Update a workspace
 */
export async function updateWorkspace(
  workspaceId: string,
  updates: UpdateWorkspaceInput
): Promise<Workspace | null> {
  const setClauses: string[] = [];
  const values: unknown[] = [];
  let paramIndex = 1;

  if (updates.name !== undefined) {
    setClauses.push(`name = $${paramIndex++}`);
    values.push(updates.name);
  }

  if (updates.description !== undefined) {
    setClauses.push(`description = $${paramIndex++}`);
    values.push(updates.description);
  }

  if (setClauses.length === 0) {
    return findWorkspaceById(workspaceId);
  }

  values.push(workspaceId);

  const result = await query<Workspace>(
    `UPDATE workspaces SET ${setClauses.join(", ")}, updated_at = NOW()
     WHERE id = $${paramIndex}
     RETURNING *`,
    values
  );

  return result.rows[0] || null;
}

/**
 * Delete a workspace
 */
export async function deleteWorkspace(workspaceId: string): Promise<boolean> {
  const result = await query("DELETE FROM workspaces WHERE id = $1", [workspaceId]);
  return (result.rowCount || 0) > 0;
}

/**
 * Check if user owns workspace
 */
export async function userOwnsWorkspace(userId: string, workspaceId: string): Promise<boolean> {
  const result = await query(
    "SELECT 1 FROM workspaces WHERE id = $1 AND user_id = $2",
    [workspaceId, userId]
  );
  return result.rows.length > 0;
}

// =============================================================================
// Workspace File Queries
// =============================================================================

/**
 * Find all files in a workspace (latest revisions only)
 */
export async function findLatestWorkspaceFiles(workspaceId: string): Promise<LatestWorkspaceFile[]> {
  return queryMany<LatestWorkspaceFile>(
    "SELECT * FROM latest_workspace_files WHERE workspace_id = $1 ORDER BY file_path",
    [workspaceId]
  );
}

/**
 * Find specific file (latest revision)
 */
export async function findLatestWorkspaceFile(
  workspaceId: string,
  filePath: string
): Promise<LatestWorkspaceFile | null> {
  return queryOne<LatestWorkspaceFile>(
    "SELECT * FROM latest_workspace_files WHERE workspace_id = $1 AND file_path = $2",
    [workspaceId, filePath]
  );
}

/**
 * Find all revisions of a file
 */
export async function findFileRevisions(
  workspaceId: string,
  filePath: string
): Promise<WorkspaceFile[]> {
  return queryMany<WorkspaceFile>(
    `SELECT * FROM workspace_files
     WHERE workspace_id = $1 AND file_path = $2
     ORDER BY revision_number DESC`,
    [workspaceId, filePath]
  );
}

/**
 * Create or update a workspace file (creates new revision)
 */
export async function createWorkspaceFile(
  fileData: CreateWorkspaceFileInput
): Promise<WorkspaceFile> {
  // Get next revision number
  const latestRevision = await queryOne<{ max_revision: number }>(
    `SELECT COALESCE(MAX(revision_number), 0) AS max_revision
     FROM workspace_files
     WHERE workspace_id = $1 AND file_path = $2`,
    [fileData.workspace_id, fileData.file_path]
  );

  const nextRevision = (latestRevision?.max_revision || 0) + 1;

  const result = await query<WorkspaceFile>(
    `INSERT INTO workspace_files (workspace_id, file_path, content, revision_number)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [fileData.workspace_id, fileData.file_path, fileData.content, nextRevision]
  );

  return result.rows[0];
}

/**
 * Delete all revisions of a file
 */
export async function deleteWorkspaceFile(
  workspaceId: string,
  filePath: string
): Promise<boolean> {
  const result = await query(
    "DELETE FROM workspace_files WHERE workspace_id = $1 AND file_path = $2",
    [workspaceId, filePath]
  );
  return (result.rowCount || 0) > 0;
}

// =============================================================================
// Workspace Chat Queries
// =============================================================================

/**
 * Find all chat messages for a workspace
 */
export async function findWorkspaceChatMessages(workspaceId: string): Promise<WorkspaceChat[]> {
  return queryMany<WorkspaceChat>(
    "SELECT * FROM workspace_chat WHERE workspace_id = $1 ORDER BY created_at ASC",
    [workspaceId]
  );
}

/**
 * Find recent chat messages (with limit)
 */
export async function findRecentChatMessages(
  workspaceId: string,
  limit: number = 50
): Promise<WorkspaceChat[]> {
  return queryMany<WorkspaceChat>(
    `SELECT * FROM workspace_chat
     WHERE workspace_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [workspaceId, limit]
  );
}

/**
 * Create a chat message
 */
export async function createChatMessage(chatData: CreateWorkspaceChatInput): Promise<WorkspaceChat> {
  const result = await query<WorkspaceChat>(
    `INSERT INTO workspace_chat (workspace_id, role, content, tool_calls, tool_results)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      chatData.workspace_id,
      chatData.role,
      chatData.content,
      chatData.tool_calls ? JSON.stringify(chatData.tool_calls) : null,
      chatData.tool_results ? JSON.stringify(chatData.tool_results) : null,
    ]
  );

  return result.rows[0];
}

/**
 * Delete all chat messages for a workspace
 */
export async function deleteWorkspaceChatMessages(workspaceId: string): Promise<number> {
  const result = await query(
    "DELETE FROM workspace_chat WHERE workspace_id = $1",
    [workspaceId]
  );
  return result.rowCount || 0;
}

/**
 * Get chat message count for a workspace
 */
export async function getChatMessageCount(workspaceId: string): Promise<number> {
  const result = await queryOne<{ count: string }>(
    "SELECT COUNT(*) AS count FROM workspace_chat WHERE workspace_id = $1",
    [workspaceId]
  );
  return parseInt(result?.count || "0", 10);
}
