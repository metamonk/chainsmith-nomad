# System Patterns: Chartsmith

**Last Updated**: 2025-11-15

## Architecture Overview

### System Design
Next.js-based full-stack application with Server Components, Server Actions, and Vercel AI SDK integration. Single TypeScript codebase with PostgreSQL database and Helm CLI integration.

```
Browser (React 19)
    ↓
Next.js App Router (Server Components + Client Components)
    ↓
├── Server Actions (data mutations)
├── Vercel AI SDK (LLM integration)
└── lib/* (business logic)
    ↓
├── PostgreSQL (data persistence)
├── OpenAI GPT-4 (via Vercel AI SDK)
└── Helm CLI (via nodejs-helm wrapper)
```

### Module Structure
```
chartsmith-app/
├── app/                # Next.js App Router pages
├── components/ui/      # Reusable UI components
├── atoms/             # Jotai state atoms
├── lib/
│   ├── workspace/     # Workspace operations
│   ├── llm/          # AI integration
│   ├── helm/         # Helm operations
│   ├── data/         # Database layer
│   └── utils/        # Utilities
├── db/migrations/    # Database migrations
└── tests/            # Unit and E2E tests
```

---

## Design Patterns

### Pattern 1: Server Components First
**When to use**: Default for all pages and non-interactive components
**Example**:
```typescript
// Server Component (default)
export default async function WorkspacePage({ params }) {
  const workspace = await getWorkspace(params.id);
  return <WorkspaceLayout workspace={workspace} />;
}
```

### Pattern 2: Server Actions for Mutations
**When to use**: All data mutations (create, update, delete)
**Example**:
```typescript
"use server";
export async function createWorkspaceAction(name: string) {
  const workspace = await createWorkspace({ name });
  revalidatePath("/workspaces");
  return workspace;
}
```

### Pattern 3: Jotai Atoms for Client State
**When to use**: Client-side state management
**Example**:
```typescript
export const workspaceAtom = atom<Workspace | null>(null);
const [workspace, setWorkspace] = useAtom(workspaceAtom);
```

### Pattern 4: Tool Calling for External Operations
**When to use**: Helm operations, file operations
**Example**:
```typescript
const helmTemplateTool = tool({
  description: "Render Helm chart template",
  parameters: z.object({ chartPath: z.string() }),
  execute: async ({ chartPath }) => executeHelmTemplate(chartPath),
});
```

---

## Key Invariants

### Database Invariants
- All queries use parameterized statements (SQL injection prevention)
- Workspace files have unique constraint: (workspace_id, file_path, revision_number)
- Users can only access their own workspaces
- Transactions used for multi-step operations

### AI Integration Invariants
- System prompts loaded from system-prompts.ts (single source of truth)
- Tool definitions match execution implementations
- Streaming responses always persisted after completion
- Token limits enforced before sending to OpenAI

### Helm Integration Invariants
- All chart paths sanitized before execution
- Helm binary must be present in deployment environment
- Errors from Helm parsed and returned to LLM
- No destructive operations (install, delete) in MVP

---

## Data Flow

### Server → Client Flow
1. Server Component fetches data from database
2. Data passed as props to Client Component
3. Client Component initializes Jotai atoms
4. Child components consume atoms

### Client → Server Flow
1. User interaction in Client Component
2. Component calls Server Action
3. Server Action validates input (Zod)
4. Server Action calls lib function
5. lib function updates database
6. revalidatePath() triggers re-render

### AI Streaming Flow
1. User submits message
2. Server Action loads conversation history
3. Server Action calls Vercel AI SDK streamText()
4. Tokens streamed to client in real-time
5. Client renders incrementally
6. Complete response saved to database

---

## Integration Points

### OpenAI via Vercel AI SDK
- **Purpose**: LLM for conversational chart creation
- **How we use it**: streamText() with GPT-4 Turbo
- **Failure handling**: Rate limit errors, context length errors caught and returned to user
- **Configuration**: lib/llm/config.ts

### Helm CLI via nodejs-helm
- **Purpose**: Chart template rendering and validation
- **How we use it**: Wrapper executes helm template, helm lint
- **Failure handling**: Parse stderr, return formatted errors to LLM
- **Requirement**: Helm binary in PATH

### PostgreSQL
- **Purpose**: Persistent data storage
- **How we use it**: Direct pg library with connection pooling
- **Failure handling**: Connection errors logged, user sees generic error
- **Configuration**: DATABASE_URL environment variable

---

## Performance Considerations

### Optimization Strategy
- Server Components reduce client bundle size
- Code splitting for heavy components (Monaco Editor)
- Database indexes on common queries
- Connection pooling for database
- Streaming for long-running LLM operations

### Caching Strategy
- Next.js automatically caches Server Component renders
- revalidatePath() used to invalidate specific pages
- No application-level caching in MVP (future: Redis for LLM responses)

### Scaling Approach
- Horizontal: Multiple Next.js instances behind load balancer
- Database: Connection pool sizing, read replicas (future)
- LLM: Rate limiting per user, request queuing (future)

---

## Security Patterns

### Input Validation
All user inputs validated with Zod before processing

### Authentication
OAuth-only (Google, GitHub) via NextAuth.js

### Authorization
Row-level: Users can only access their workspaces

### Command Sanitization
Helm paths validated (no `..`, no special characters)
