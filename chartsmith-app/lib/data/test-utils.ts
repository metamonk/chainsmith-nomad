/**
 * Database testing utilities
 * Helper functions for testing database operations
 */

import { query, transaction, getClient } from "@/lib/data/db";
import type {
  User,
  Workspace,
  WorkspaceFile,
  WorkspaceChat,
  CreateUserInput,
  CreateWorkspaceInput,
  CreateWorkspaceFileInput,
  CreateWorkspaceChatInput,
} from "@/lib/types/database";

/**
 * Test data factory for users
 */
export async function createTestUser(
  overrides: Partial<CreateUserInput> = {}
): Promise<User> {
  const userData: CreateUserInput = {
    email: overrides.email || `test-${Date.now()}@example.com`,
    name: overrides.name || "Test User",
    provider: overrides.provider || "google",
    provider_id: overrides.provider_id || `test-${Date.now()}`,
  };

  const result = await query<User>(
    `INSERT INTO users (email, name, provider, provider_id)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [userData.email, userData.name, userData.provider, userData.provider_id]
  );

  return result.rows[0];
}

/**
 * Test data factory for workspaces
 */
export async function createTestWorkspace(
  userId: string,
  overrides: Partial<CreateWorkspaceInput> = {}
): Promise<Workspace> {
  const workspaceData: CreateWorkspaceInput = {
    user_id: userId,
    name: overrides.name || `test-workspace-${Date.now()}`,
    description: overrides.description,
  };

  const result = await query<Workspace>(
    `INSERT INTO workspaces (user_id, name, description)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [workspaceData.user_id, workspaceData.name, workspaceData.description]
  );

  return result.rows[0];
}

/**
 * Test data factory for workspace files
 */
export async function createTestWorkspaceFile(
  workspaceId: string,
  overrides: Partial<CreateWorkspaceFileInput> = {}
): Promise<WorkspaceFile> {
  const fileData: CreateWorkspaceFileInput = {
    workspace_id: workspaceId,
    file_path: overrides.file_path || `test-file-${Date.now()}.yaml`,
    content: overrides.content || "# Test file content",
    revision_number: overrides.revision_number || 1,
  };

  const result = await query<WorkspaceFile>(
    `INSERT INTO workspace_files (workspace_id, file_path, content, revision_number)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [fileData.workspace_id, fileData.file_path, fileData.content, fileData.revision_number]
  );

  return result.rows[0];
}

/**
 * Test data factory for workspace chat
 */
export async function createTestWorkspaceChat(
  workspaceId: string,
  overrides: Partial<CreateWorkspaceChatInput> = {}
): Promise<WorkspaceChat> {
  const chatData: CreateWorkspaceChatInput = {
    workspace_id: workspaceId,
    role: overrides.role || "user",
    content: overrides.content || "Test message",
    tool_calls: overrides.tool_calls,
    tool_results: overrides.tool_results,
  };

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
 * Create a complete test workspace with user, files, and chat
 */
export async function createCompleteTestWorkspace(): Promise<{
  user: User;
  workspace: Workspace;
  files: WorkspaceFile[];
  chatMessages: WorkspaceChat[];
}> {
  const user = await createTestUser();
  const workspace = await createTestWorkspace(user.id);

  const files = await Promise.all([
    createTestWorkspaceFile(workspace.id, { file_path: "Chart.yaml" }),
    createTestWorkspaceFile(workspace.id, { file_path: "values.yaml" }),
  ]);

  const chatMessages = await Promise.all([
    createTestWorkspaceChat(workspace.id, { role: "user", content: "Create a chart" }),
    createTestWorkspaceChat(workspace.id, { role: "assistant", content: "Creating chart..." }),
  ]);

  return { user, workspace, files, chatMessages };
}

/**
 * Clean up test data by user email pattern
 */
export async function cleanupTestUsers(emailPattern: string = "test-%"): Promise<number> {
  const result = await query(
    "DELETE FROM users WHERE email LIKE $1",
    [emailPattern]
  );
  return result.rowCount || 0;
}

/**
 * Clean up test data by workspace name pattern
 */
export async function cleanupTestWorkspaces(namePattern: string = "test-workspace-%"): Promise<number> {
  const result = await query(
    "DELETE FROM workspaces WHERE name LIKE $1",
    [namePattern]
  );
  return result.rowCount || 0;
}

/**
 * Clean up all test data (cascade delete will handle related records)
 */
export async function cleanupAllTestData(): Promise<void> {
  await transaction(async (client) => {
    await client.query("DELETE FROM users WHERE email LIKE 'test-%'");
    await client.query("DELETE FROM workspaces WHERE name LIKE 'test-workspace-%'");
  });
}

/**
 * Truncate all tables (for full cleanup in tests)
 */
export async function truncateAllTables(): Promise<void> {
  await query(
    "TRUNCATE users, workspaces, workspace_files, workspace_chat CASCADE"
  );
}

/**
 * Get count of records in a table
 */
export async function getTableCount(tableName: string): Promise<number> {
  const result = await query(
    `SELECT COUNT(*) AS count FROM ${tableName}`
  );
  return parseInt(result.rows[0]?.count || "0", 10);
}

/**
 * Assert that a user exists by email
 */
export async function assertUserExists(email: string): Promise<User> {
  const result = await query<User>(
    "SELECT * FROM users WHERE email = $1",
    [email]
  );

  if (result.rows.length === 0) {
    throw new Error(`Expected user with email ${email} to exist`);
  }

  return result.rows[0];
}

/**
 * Assert that a workspace exists by name
 */
export async function assertWorkspaceExists(name: string): Promise<Workspace> {
  const result = await query<Workspace>(
    "SELECT * FROM workspaces WHERE name = $1",
    [name]
  );

  if (result.rows.length === 0) {
    throw new Error(`Expected workspace with name ${name} to exist`);
  }

  return result.rows[0];
}

/**
 * Assert that a file exists in a workspace
 */
export async function assertFileExists(
  workspaceId: string,
  filePath: string
): Promise<WorkspaceFile> {
  const result = await query<WorkspaceFile>(
    "SELECT * FROM workspace_files WHERE workspace_id = $1 AND file_path = $2",
    [workspaceId, filePath]
  );

  if (result.rows.length === 0) {
    throw new Error(`Expected file ${filePath} to exist in workspace ${workspaceId}`);
  }

  return result.rows[0];
}

/**
 * Get all chat messages for a workspace
 */
export async function getWorkspaceChatMessages(workspaceId: string): Promise<WorkspaceChat[]> {
  const result = await query<WorkspaceChat>(
    "SELECT * FROM workspace_chat WHERE workspace_id = $1 ORDER BY created_at ASC",
    [workspaceId]
  );

  return result.rows;
}

/**
 * Get latest file revision
 */
export async function getLatestFileRevision(
  workspaceId: string,
  filePath: string
): Promise<WorkspaceFile | null> {
  const result = await query<WorkspaceFile>(
    `SELECT * FROM workspace_files
     WHERE workspace_id = $1 AND file_path = $2
     ORDER BY revision_number DESC
     LIMIT 1`,
    [workspaceId, filePath]
  );

  return result.rows[0] || null;
}

/**
 * Wait for async database operations to complete
 * Useful for testing race conditions
 */
export async function waitForDatabase(ms: number = 100): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}
