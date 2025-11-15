/**
 * TypeScript type definitions for database entities
 * These types match the PostgreSQL schema
 */

/**
 * User account from OAuth provider
 */
export interface User {
  id: string; // UUID
  email: string;
  name: string | null;
  image_url: string | null;
  provider: "google" | "github";
  provider_id: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * User data for creating a new user
 */
export interface CreateUserInput {
  email: string;
  name?: string;
  image_url?: string;
  provider: "google" | "github";
  provider_id: string;
}

/**
 * Workspace (Helm chart project)
 */
export interface Workspace {
  id: string; // UUID
  user_id: string; // UUID
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Workspace data for creating a new workspace
 */
export interface CreateWorkspaceInput {
  user_id: string;
  name: string;
  description?: string;
}

/**
 * Workspace data for updating an existing workspace
 */
export interface UpdateWorkspaceInput {
  name?: string;
  description?: string;
}

/**
 * Workspace file with revision history
 */
export interface WorkspaceFile {
  id: string; // UUID
  workspace_id: string; // UUID
  file_path: string;
  content: string;
  revision_number: number;
  created_at: Date;
}

/**
 * Workspace file data for creating a new file revision
 */
export interface CreateWorkspaceFileInput {
  workspace_id: string;
  file_path: string;
  content: string;
  revision_number?: number; // Defaults to 1 if not provided
}

/**
 * Chat message role
 */
export type ChatRole = "user" | "assistant" | "system";

/**
 * Tool call from AI SDK
 */
export interface ToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string; // JSON string
  };
}

/**
 * Tool execution result
 */
export interface ToolResult {
  tool_call_id: string;
  output: string;
}

/**
 * Chat message in workspace conversation
 */
export interface WorkspaceChat {
  id: string; // UUID
  workspace_id: string; // UUID
  role: ChatRole;
  content: string;
  tool_calls: ToolCall[] | null;
  tool_results: ToolResult[] | null;
  created_at: Date;
}

/**
 * Chat message data for creating a new message
 */
export interface CreateWorkspaceChatInput {
  workspace_id: string;
  role: ChatRole;
  content: string;
  tool_calls?: ToolCall[];
  tool_results?: ToolResult[];
}

/**
 * Workspace with file count (joined query result)
 */
export interface WorkspaceWithStats extends Workspace {
  file_count: number;
  message_count: number;
}

/**
 * Latest file version (from latest_workspace_files view)
 */
export interface LatestWorkspaceFile {
  id: string; // UUID
  workspace_id: string; // UUID
  file_path: string;
  content: string;
  revision_number: number;
  created_at: Date;
}

/**
 * File revision with metadata
 */
export interface FileRevision {
  revision_number: number;
  content: string;
  created_at: Date;
}

/**
 * Workspace file with all revisions
 */
export interface WorkspaceFileHistory {
  file_path: string;
  workspace_id: string;
  revisions: FileRevision[];
}

/**
 * User with workspace count (joined query result)
 */
export interface UserWithStats extends User {
  workspace_count: number;
}

/**
 * Chat conversation summary
 */
export interface ConversationSummary {
  workspace_id: string;
  total_messages: number;
  last_message_at: Date;
  first_message_at: Date;
}

/**
 * Database health check result
 */
export interface DatabaseHealth {
  healthy: boolean;
  latency_ms?: number;
  error?: string;
}

/**
 * Database connection pool statistics
 */
export interface PoolStats {
  totalCount: number;
  idleCount: number;
  waitingCount: number;
}
