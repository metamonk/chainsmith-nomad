# Best Practices for Chartsmith Development

## Document Purpose

This document outlines development best practices, coding standards, and patterns for building Chartsmith. These guidelines ensure code quality, maintainability, and consistency across the codebase.

## General Principles

### Simplicity Over Complexity
- Choose the simplest solution that meets requirements
- Avoid premature optimization
- Prefer composition over inheritance
- Keep functions small and focused (< 50 lines ideally)
- Avoid deep nesting (max 3-4 levels)

### Code for Humans
- Write self-documenting code with clear naming
- Add comments only when code cannot be self-explanatory
- Use TypeScript types to communicate intent
- Write code that is easy to delete and replace
- Optimize for readability over cleverness

### Test-Driven Mindset
- Write testable code
- Consider test cases while designing functions
- Isolate side effects to make testing easier
- Mock external dependencies in tests
- Maintain high test coverage for critical paths

## TypeScript Best Practices

### Type Safety

Always use explicit types, avoid `any`:

```typescript
// Bad
function processData(data: any) {
  return data.map(item => item.value);
}

// Good
interface DataItem {
  id: string;
  value: number;
}

function processData(data: DataItem[]): number[] {
  return data.map(item => item.value);
}
```

### Type Guards

Use type guards for runtime type checking:

```typescript
function isWorkspace(obj: unknown): obj is Workspace {
  return (
    typeof obj === "object" &&
    obj !== null &&
    "id" in obj &&
    "name" in obj
  );
}
```

### Avoid Non-Null Assertions

Prefer proper null checks over `!` operator:

```typescript
// Bad
const name = user!.name;

// Good
const name = user?.name ?? "Unknown";
```

## React and Next.js Patterns

### Server Components First

Default to Server Components, use Client Components only when needed:

```typescript
// app/workspace/[id]/page.tsx (Server Component)
export default async function WorkspacePage({ params }: { params: { id: string } }) {
  const workspace = await getWorkspace(params.id);

  return (
    <div>
      <WorkspaceHeader workspace={workspace} />
      <WorkspaceContent workspaceId={params.id} />
    </div>
  );
}
```

Use `"use client"` only for:
- Event handlers
- Browser APIs
- React hooks (useState, useEffect, etc.)
- Jotai atoms consumers

### Server Actions

All data mutations should use Server Actions:

```typescript
// lib/workspace/actions/create-workspace.ts
"use server";

import { revalidatePath } from "next/cache";
import { createWorkspace } from "@/lib/workspace/workspace";

export async function createWorkspaceAction(name: string, description?: string) {
  const workspace = await createWorkspace({ name, description });

  revalidatePath("/workspaces");

  return workspace;
}
```

### State Management with Jotai

Use Jotai atoms for client-side state:

```typescript
// atoms/workspace.ts
import { atom } from "jotai";

export const workspaceAtom = atom<Workspace | null>(null);

// Derived atoms
export const workspaceNameAtom = atom(
  (get) => get(workspaceAtom)?.name ?? "Untitled"
);

// Write atoms
export const updateWorkspaceNameAtom = atom(
  null,
  (get, set, newName: string) => {
    const workspace = get(workspaceAtom);
    if (workspace) {
      set(workspaceAtom, { ...workspace, name: newName });
    }
  }
);
```

Component usage:

```typescript
"use client";

import { useAtom } from "jotai";
import { workspaceNameAtom } from "@/atoms/workspace";

export function WorkspaceTitle() {
  const [name] = useAtom(workspaceNameAtom);
  return <h1>{name}</h1>;
}
```

### Component Organization

Structure components consistently:

```typescript
"use client";

import { useState } from "react";
import { useAtom } from "jotai";

// Types
interface MyComponentProps {
  title: string;
  onAction?: () => void;
}

// Component
export function MyComponent({ title, onAction }: MyComponentProps) {
  // Hooks first
  const [isOpen, setIsOpen] = useState(false);
  const [data] = useAtom(dataAtom);

  // Event handlers
  const handleClick = () => {
    setIsOpen(true);
    onAction?.();
  };

  // Render
  return (
    <div>
      <h2>{title}</h2>
      <button onClick={handleClick}>Action</button>
    </div>
  );
}
```

## Database Patterns

### Query Safety

Always use parameterized queries:

```typescript
// Bad - SQL injection risk
const result = await query(`SELECT * FROM users WHERE id = '${userId}'`);

// Good - parameterized
const result = await query("SELECT * FROM users WHERE id = $1", [userId]);
```

### Transaction Usage

Use transactions for multi-step operations:

```typescript
import { transaction } from "@/lib/data/db";

async function transferWorkspace(workspaceId: string, newOwnerId: string) {
  return transaction(async (client) => {
    // Update workspace owner
    await client.query(
      "UPDATE workspaces SET user_id = $1 WHERE id = $2",
      [newOwnerId, workspaceId]
    );

    // Log transfer
    await client.query(
      "INSERT INTO workspace_transfers (workspace_id, new_owner_id) VALUES ($1, $2)",
      [workspaceId, newOwnerId]
    );
  });
}
```

### Type-Safe Queries

Define return types for database queries:

```typescript
interface WorkspaceRow {
  id: string;
  name: string;
  user_id: string;
  created_at: Date;
}

async function getWorkspace(id: string): Promise<Workspace | null> {
  const rows = await query<WorkspaceRow>(
    "SELECT * FROM workspaces WHERE id = $1",
    [id]
  );

  return rows[0] || null;
}
```

## AI Integration Patterns

### System Prompts

Keep system prompts in dedicated files:

```typescript
// lib/llm/system-prompts.ts

export const basePrompt = `You are ChartSmith...`;

export function getSystemPrompt(context: WorkspaceContext): string {
  return `${basePrompt}\n\n<context>${JSON.stringify(context)}</context>`;
}
```

### Tool Definitions

Define tools with clear descriptions and schemas:

```typescript
import { tool } from "ai";
import { z } from "zod";

export const myTool = tool({
  description: "Clear, concise description of what this tool does",
  parameters: z.object({
    param1: z.string().describe("What param1 represents"),
    param2: z.number().optional().describe("What param2 represents"),
  }),
  execute: async ({ param1, param2 }) => {
    // Implementation
    return { success: true, result: "..." };
  },
});
```

### Error Handling

Always handle LLM errors gracefully:

```typescript
try {
  const result = await streamText({
    model: llmConfig.model,
    messages,
    tools,
  });

  return result;
} catch (error) {
  if (error.status === 429) {
    // Rate limit
    throw new RateLimitError();
  }

  logger.error("LLM error", error);
  throw new LLMError("Failed to generate response", error);
}
```

## Error Handling

### Custom Errors

Create domain-specific error types:

```typescript
export class WorkspaceNotFoundError extends AppError {
  constructor(workspaceId: string) {
    super(`Workspace ${workspaceId} not found`, "WORKSPACE_NOT_FOUND", 404);
  }
}

export class UnauthorizedWorkspaceAccessError extends AppError {
  constructor(workspaceId: string) {
    super(
      `Not authorized to access workspace ${workspaceId}`,
      "UNAUTHORIZED",
      403
    );
  }
}
```

### Error Boundaries

Implement error boundaries for UI:

```typescript
"use client";

import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("Error boundary caught:", error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }

    return this.props.children;
  }
}
```

## Testing Best Practices

### Unit Tests

Test business logic in isolation:

```typescript
// lib/workspace/workspace.test.ts
import { describe, it, expect, beforeEach } from "@jest/globals";
import { createWorkspace } from "./workspace";

describe("createWorkspace", () => {
  beforeEach(async () => {
    await clearDatabase();
  });

  it("should create a workspace with valid data", async () => {
    const workspace = await createWorkspace({
      userId: "user-1",
      name: "Test Workspace",
    });

    expect(workspace.id).toBeDefined();
    expect(workspace.name).toBe("Test Workspace");
  });

  it("should throw error with invalid user", async () => {
    await expect(
      createWorkspace({
        userId: "invalid",
        name: "Test",
      })
    ).rejects.toThrow();
  });
});
```

### Integration Tests

Test Server Actions with real database:

```typescript
import { createWorkspaceAction } from "@/lib/workspace/actions/create-workspace";

describe("createWorkspaceAction", () => {
  it("should create workspace and revalidate path", async () => {
    const workspace = await createWorkspaceAction("New Workspace");

    expect(workspace).toBeDefined();

    // Verify in database
    const fetched = await getWorkspace(workspace.id);
    expect(fetched?.name).toBe("New Workspace");
  });
});
```

### E2E Tests

Test critical user flows:

```typescript
// tests/e2e/workspace-creation.spec.ts
import { test, expect } from "@playwright/test";

test("user can create and open workspace", async ({ page }) => {
  await page.goto("/workspaces");

  await page.click("button:has-text('New Workspace')");
  await page.fill("input[name='name']", "E2E Test Workspace");
  await page.click("button:has-text('Create')");

  await expect(page).toHaveURL(/\/workspace\/[a-z0-9-]+/);
  await expect(page.locator("h1")).toContainText("E2E Test Workspace");
});
```

## Security Best Practices

### Input Validation

Validate all user inputs with Zod:

```typescript
import { z } from "zod";

const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
});

export async function createWorkspaceAction(data: unknown) {
  const validated = createWorkspaceSchema.parse(data);
  return createWorkspace(validated);
}
```

### Authentication Checks

Always verify user permissions:

```typescript
export async function deleteWorkspaceAction(workspaceId: string) {
  const session = await getServerSession();

  if (!session?.user) {
    throw new UnauthorizedError();
  }

  const workspace = await getWorkspace(workspaceId);

  if (workspace.user_id !== session.user.id) {
    throw new UnauthorizedWorkspaceAccessError(workspaceId);
  }

  await deleteWorkspace(workspaceId);
}
```

### Helm Command Sanitization

Sanitize all Helm inputs:

```typescript
function sanitizeChartPath(path: string): string {
  // Remove dangerous characters
  const sanitized = path.replace(/[;&|`$()]/g, "");

  // Validate path doesn't escape workspace
  if (sanitized.includes("..")) {
    throw new Error("Invalid chart path");
  }

  return sanitized;
}
```

## Performance Best Practices

### Database Queries

Use indexes for common queries:

```sql
CREATE INDEX idx_workspace_files_workspace_revision
  ON workspace_files(workspace_id, revision_number);
```

Select only needed columns:

```typescript
// Bad
const workspaces = await query("SELECT * FROM workspaces WHERE user_id = $1", [userId]);

// Good
const workspaces = await query(
  "SELECT id, name, created_at FROM workspaces WHERE user_id = $1",
  [userId]
);
```

### Component Optimization

Use React.memo for expensive components:

```typescript
import { memo } from "react";

export const ExpensiveComponent = memo(function ExpensiveComponent({ data }) {
  // Expensive rendering logic
  return <div>{/* ... */}</div>;
});
```

Lazy load heavy components:

```typescript
import dynamic from "next/dynamic";

const MonacoEditor = dynamic(() => import("@/components/CodeEditor"), {
  loading: () => <div>Loading editor...</div>,
  ssr: false,
});
```

## Code Review Guidelines

### What to Look For

1. **Correctness**: Does the code do what it's supposed to?
2. **Tests**: Are there adequate tests?
3. **Security**: Any security vulnerabilities?
4. **Performance**: Any obvious performance issues?
5. **Readability**: Is the code easy to understand?
6. **Consistency**: Does it follow project patterns?
7. **Error Handling**: Are errors handled properly?

### Review Comments

Be constructive and specific:

```
// Bad
"This code is bad"

// Good
"Consider extracting this logic into a separate function for better testability.
For example: extractUserPermissions(user, workspace)"
```

## Git Commit Guidelines

### Commit Messages

Follow conventional commits format:

```
type(scope): subject

body (optional)

footer (optional)
```

Types:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation
- `style`: Formatting, no code change
- `refactor`: Code change that neither fixes bug nor adds feature
- `test`: Adding tests
- `chore`: Maintenance

Examples:
```
feat(workspace): add workspace sharing functionality

fix(chat): resolve streaming response rendering issue

docs(api): update Helm integration documentation

refactor(database): simplify query helper functions
```

### Branch Naming

Use descriptive branch names:

```
feature/workspace-sharing
fix/chat-streaming-bug
docs/api-documentation
refactor/database-queries
```

## Documentation

### Code Documentation

Document complex logic:

```typescript
/**
 * Calculates the next revision number for a workspace.
 *
 * Revision numbers are monotonically increasing integers that represent
 * the state of the workspace at a point in time. This function queries
 * the current maximum revision and increments it.
 *
 * @param workspaceId - The workspace ID
 * @returns The next revision number (current max + 1)
 */
async function getNextRevisionNumber(workspaceId: string): Promise<number> {
  // Implementation
}
```

### README Files

Each major directory should have a README:

```markdown
# Workspace Management

This module handles all workspace-related operations including creation,
retrieval, updating, and deletion.

## Key Files

- `workspace.ts` - Core workspace functions
- `files.ts` - File management within workspaces
- `actions/` - Server Actions for workspace operations

## Usage

See _docs/architecture.md for detailed usage examples.
```

## Continuous Improvement

### Refactoring

Refactor incrementally:
- Don't rewrite large sections at once
- Keep refactoring PRs small and focused
- Always have tests before refactoring
- Refactor when adding new features, not separately

### Learning

Stay updated:
- Follow Next.js release notes
- Monitor Vercel AI SDK updates
- Review OpenAI API changes
- Track security advisories

### Feedback

Continuously improve:
- Request code reviews from peers
- Share learnings in team discussions
- Document patterns that work well
- Update this guide as patterns evolve

## Cross-References

- Architecture: _docs/architecture.md
- Task List: _docs/task-list.md
- Required Reading: _docs/required-reading.md
