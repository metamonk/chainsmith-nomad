-- Chartsmith Database Schema
-- PostgreSQL 15+

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
-- Stores user accounts from OAuth providers (Google, GitHub)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255),
  image_url TEXT,
  provider VARCHAR(50) NOT NULL, -- 'google' | 'github'
  provider_id VARCHAR(255) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

  -- Ensure unique provider + provider_id combination
  CONSTRAINT unique_provider_account UNIQUE (provider, provider_id)
);

-- Index for fast email lookups during authentication
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_provider ON users(provider, provider_id);

-- Workspaces table
-- Each workspace represents a Helm chart project
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

  -- User can have multiple workspaces, but names should be descriptive
  CONSTRAINT check_workspace_name_length CHECK (LENGTH(TRIM(name)) >= 1)
);

-- Index for fast user workspace lookups
CREATE INDEX idx_workspaces_user_id ON workspaces(user_id);
CREATE INDEX idx_workspaces_created_at ON workspaces(created_at DESC);

-- Workspace files table
-- Stores Helm chart files with revision history
CREATE TABLE workspace_files (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  file_path VARCHAR(500) NOT NULL, -- e.g., 'Chart.yaml', 'templates/deployment.yaml'
  content TEXT NOT NULL,
  revision_number INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

  -- Ensure unique file_path per workspace per revision
  CONSTRAINT unique_workspace_file_revision UNIQUE (workspace_id, file_path, revision_number),

  -- File path must be valid (no leading/trailing slashes, no ..)
  CONSTRAINT check_file_path_valid CHECK (
    file_path !~ '^/' AND
    file_path !~ '/$' AND
    file_path !~ '\.\.'
  ),

  -- Revision number must be positive
  CONSTRAINT check_revision_positive CHECK (revision_number > 0)
);

-- Index for fast file lookups within a workspace
CREATE INDEX idx_workspace_files_workspace_id ON workspace_files(workspace_id);
CREATE INDEX idx_workspace_files_path ON workspace_files(workspace_id, file_path);
CREATE INDEX idx_workspace_files_revision ON workspace_files(workspace_id, file_path, revision_number DESC);

-- Workspace chat table
-- Stores conversation history between user and AI
CREATE TABLE workspace_chat (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL, -- 'user' | 'assistant' | 'system'
  content TEXT NOT NULL,
  tool_calls JSONB, -- Store tool calls from AI SDK
  tool_results JSONB, -- Store tool execution results
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

  -- Role must be valid
  CONSTRAINT check_chat_role CHECK (role IN ('user', 'assistant', 'system'))
);

-- Index for fast chat history retrieval (ordered by time)
CREATE INDEX idx_workspace_chat_workspace_id ON workspace_chat(workspace_id, created_at ASC);
CREATE INDEX idx_workspace_chat_created_at ON workspace_chat(created_at DESC);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update updated_at on users table
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger to update updated_at on workspaces table
CREATE TRIGGER update_workspaces_updated_at
  BEFORE UPDATE ON workspaces
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- View for latest file versions (most recent revision per file)
CREATE VIEW latest_workspace_files AS
SELECT DISTINCT ON (workspace_id, file_path)
  id,
  workspace_id,
  file_path,
  content,
  revision_number,
  created_at
FROM workspace_files
ORDER BY workspace_id, file_path, revision_number DESC;

-- Comments for documentation
COMMENT ON TABLE users IS 'User accounts authenticated via OAuth (Google, GitHub)';
COMMENT ON TABLE workspaces IS 'Helm chart projects owned by users';
COMMENT ON TABLE workspace_files IS 'Helm chart files with full revision history';
COMMENT ON TABLE workspace_chat IS 'Conversation history between user and AI assistant';
COMMENT ON VIEW latest_workspace_files IS 'Latest revision of each file in all workspaces';

COMMENT ON COLUMN workspace_files.file_path IS 'Relative path within chart (e.g., Chart.yaml, templates/deployment.yaml)';
COMMENT ON COLUMN workspace_files.revision_number IS 'Auto-incremented version number for file history';
COMMENT ON COLUMN workspace_chat.tool_calls IS 'JSON array of AI SDK tool invocations';
COMMENT ON COLUMN workspace_chat.tool_results IS 'JSON array of tool execution results';
