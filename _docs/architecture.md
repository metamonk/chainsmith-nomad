# Architecture

## Document Purpose

This document describes the technical architecture for Chartsmith, an AI-powered tool that helps developers build better Helm charts for Kubernetes. This document is optimized for both human developers and AI models to understand the system design, technology choices, and implementation patterns.

## Executive Summary

Chartsmith is a Next.js-based web application that uses OpenAI's GPT-4 (via Vercel AI SDK) to assist developers in creating, modifying, and optimizing Helm charts through conversational AI. The architecture prioritizes simplicity, leveraging Next.js App Router for both frontend and backend logic, with minimal external dependencies.

## Core Architecture Principles

### Simplicity First
- Single Next.js application handles both UI and API logic
- Avoid microservices and separate backend services
- Minimize external dependencies and infrastructure components
- PostgreSQL as the single source of truth for persistent data

### AI-Native Design
- Vercel AI SDK as the primary AI integration layer
- OpenAI GPT-4 Turbo as the LLM provider
- Streaming responses for real-time user feedback
- Tool calling for Helm operations and validations

### Developer Experience
- TypeScript throughout the codebase
- Server Actions pattern (not API routes) for data mutations
- Jotai for client-side state management
- Monaco Editor for code editing with syntax highlighting

## Technology Stack

### Frontend Layer
- **Framework**: Next.js 15+ with App Router
- **Language**: TypeScript 5.8+
- **UI Library**: React 19
- **Styling**: Tailwind CSS 3.4+
- **State Management**: Jotai 2.12+
- **Code Editor**: Monaco Editor 0.52+
- **Markdown Rendering**: react-markdown 10+
- **UI Components**: Radix UI primitives

### Backend Layer
- **Runtime**: Node.js 18+
- **Framework**: Next.js Server Actions
- **Database**: PostgreSQL 15+ with pgvector extension
- **ORM**: Direct pg library (no ORM abstraction)
- **AI Integration**: Vercel AI SDK 4.1+
- **LLM Provider**: OpenAI (GPT-4 Turbo)

### Kubernetes/Helm Integration
- **K8s Client**: @kubernetes/client-node
- **Helm Integration**: nodejs-helm (CLI wrapper)
- **Deployment Requirement**: Helm binary in container image

### Infrastructure
- **Hosting**: Vercel (recommended) or Docker container
- **Database Hosting**: Vercel Postgres, Supabase, or self-hosted PostgreSQL
- **File Storage**: Database (for MVP) or object storage (future)
- **Real-time Updates**: Vercel AI SDK streaming (no separate WebSocket server)

### Development Tools
- **Package Manager**: npm 9+
- **Testing**: Jest (unit), Playwright (e2e)
- **Linting**: ESLint with TypeScript plugin
- **Type Checking**: TypeScript strict mode

## System Architecture

### High-Level Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                              │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │   Chat UI   │  │ Monaco Editor│  │  File Browser    │   │
│  │  (React)    │  │   (React)    │  │    (React)       │   │
│  └──────┬──────┘  └──────┬───────┘  └────────┬─────────┘   │
│         │                │                    │              │
│         └────────────────┴────────────────────┘              │
│                          │                                   │
│                   Jotai State Layer                          │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    Next.js App Router                        │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              Server Components (RSC)                   │ │
│  │        - Layout rendering                              │ │
│  │        - Initial data fetching                         │ │
│  │        - SEO optimization                              │ │
│  └────────────────────────────────────────────────────────┘ │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              Server Actions                            │ │
│  │        - createChatMessage()                           │ │
│  │        - updateWorkspace()                             │ │
│  │        - executeHelmCommand()                          │ │
│  └────────────┬───────────────────────────────────────────┘ │
│               │                                              │
│  ┌────────────▼───────────────────────────────────────────┐ │
│  │              Business Logic (lib/*)                    │ │
│  │        - lib/workspace/                                │ │
│  │        - lib/llm/                                      │ │
│  │        - lib/helm/                                     │ │
│  └────────────┬───────────────────────────────────────────┘ │
└───────────────┼──────────────────────────────────────────────┘
                │
    ┌───────────┴───────────┬─────────────────┐
    ▼                       ▼                 ▼
┌──────────┐         ┌─────────────┐    ┌─────────┐
│PostgreSQL│         │  Vercel AI  │    │  Helm   │
│   +      │         │     SDK     │    │   CLI   │
│ pgvector │         │      ▼      │    │  Binary │
└──────────┘         │   OpenAI    │    └─────────┘
                     │   GPT-4     │
                     └─────────────┘
```

### Data Flow

#### Chat Message Flow

1. User submits message via PromptInput component
2. Component calls createChatMessageAction (Server Action)
3. Server Action:
   - Validates user session
   - Stores message in workspace_chat table
   - Calls lib/llm/chat.ts
4. lib/llm/chat.ts:
   - Loads conversation history from database
   - Loads workspace context (files, chart structure)
   - Calls Vercel AI SDK's streamText()
   - Returns streaming response
5. Stream is sent to client via Server Action
6. Client updates UI with streamed content in real-time
7. On completion, response is persisted to database

#### Helm Operation Flow

1. LLM determines Helm operation needed (via tool calling)
2. Tool handler in lib/helm/operations.ts executes
3. Helm command executed via nodejs-helm wrapper
4. Results validated and parsed
5. Results returned to LLM for interpretation
6. LLM generates user-friendly response
7. Updated files saved to database
8. Client receives update via state refresh

## Directory Structure

```
chartsmith/
├── app/                          # Next.js App Router pages
│   ├── layout.tsx                # Root layout
│   ├── page.tsx                  # Landing page
│   ├── auth/                     # Authentication pages
│   │   ├── login/
│   │   └── signup/
│   ├── workspace/                # Workspace page
│   │   └── [id]/
│   │       └── page.tsx
│   ├── workspaces/               # Workspace list
│   │   └── page.tsx
│   └── api/                      # API routes (minimal usage)
│       └── auth/
│           └── [...nextauth]/
│               └── route.ts
│
├── components/                   # React components
│   ├── ChatContainer.tsx         # Main chat interface
│   ├── ChatMessage.tsx           # Individual message display
│   ├── PromptInput.tsx           # Message input
│   ├── CodeEditor.tsx            # Monaco editor wrapper
│   ├── FileTree.tsx              # File browser
│   ├── WorkspaceContainer.tsx    # Workspace layout
│   └── ui/                       # Reusable UI components
│
├── atoms/                        # Jotai state atoms
│   ├── workspace.ts              # Workspace state
│   ├── chat.ts                   # Chat state
│   └── editor.ts                 # Editor state
│
├── lib/                          # Business logic
│   ├── workspace/                # Workspace operations
│   │   ├── workspace.ts          # Core workspace functions
│   │   ├── chat.ts               # Chat history management
│   │   ├── files.ts              # File operations
│   │   └── actions/              # Server Actions
│   │       ├── create-chat-message.ts
│   │       ├── update-file.ts
│   │       └── execute-helm.ts
│   │
│   ├── llm/                      # AI integration
│   │   ├── chat.ts               # Main chat handler
│   │   ├── system-prompts.ts    # System prompts
│   │   ├── tools.ts              # Tool definitions
│   │   └── streaming.ts          # Streaming utilities
│   │
│   ├── helm/                     # Helm operations
│   │   ├── operations.ts         # Helm command execution
│   │   ├── validation.ts         # Chart validation
│   │   └── parser.ts             # Output parsing
│   │
│   ├── data/                     # Database layer
│   │   ├── db.ts                 # Database connection
│   │   └── migrations/           # SQL migrations
│   │
│   └── utils/                    # Utility functions
│       ├── logger.ts
│       └── errors.ts
│
├── db/                           # Database scripts
│   ├── schema.sql                # Database schema
│   └── seed.sql                  # Seed data
│
├── public/                       # Static assets
│
├── _docs/                        # Documentation
│   ├── architecture.md           # This file
│   ├── task-list.md              # Development tasks
│   ├── task-tracker.md           # Task progress
│   ├── best-practices.md         # Development guidelines
│   └── required-reading.md       # Learning resources
│
├── tests/                        # Test files
│   ├── unit/
│   └── e2e/
│
├── next.config.ts                # Next.js configuration
├── tailwind.config.ts            # Tailwind configuration
├── tsconfig.json                 # TypeScript configuration
├── package.json                  # Dependencies
├── .env.example                  # Environment template
└── Dockerfile                    # Container definition
```

## Database Schema

### Core Tables

#### workspaces
```sql
CREATE TABLE workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  user_id UUID NOT NULL REFERENCES users(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  current_revision_number INTEGER NOT NULL DEFAULT 0
);
```

#### workspace_files
```sql
CREATE TABLE workspace_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  file_path VARCHAR(512) NOT NULL,
  content TEXT NOT NULL,
  revision_number INTEGER NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, file_path, revision_number)
);
CREATE INDEX idx_workspace_files_workspace_revision
  ON workspace_files(workspace_id, revision_number);
```

#### workspace_chat
```sql
CREATE TABLE workspace_chat (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  sent_by VARCHAR(50) NOT NULL, -- 'user' or 'assistant'
  prompt TEXT NOT NULL,
  response TEXT,
  is_canceled BOOLEAN NOT NULL DEFAULT FALSE,
  is_intent_complete BOOLEAN NOT NULL DEFAULT FALSE,
  revision_number INTEGER,
  response_render_id UUID,
  response_plan_id UUID,
  response_conversion_id UUID,
  response_rollback_to_revision_number INTEGER
);
CREATE INDEX idx_workspace_chat_workspace
  ON workspace_chat(workspace_id, created_at);
```

#### users
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255),
  avatar_url TEXT
);
```

## AI Integration Architecture

### Vercel AI SDK Integration

#### Core Pattern

```typescript
// lib/llm/chat.ts
import { streamText } from 'ai';
import { openai } from '@ai-sdk/openai';

export async function generateChatResponse(
  messages: Message[],
  workspace: Workspace,
  tools: ToolDefinition[]
) {
  const result = await streamText({
    model: openai('gpt-4-turbo'),
    system: getSystemPrompt(workspace),
    messages: messages,
    tools: tools,
    maxTokens: 4096,
    temperature: 0.7,
  });

  return result.toAIStreamResponse();
}
```

#### Tool Calling Pattern

```typescript
// lib/llm/tools.ts
import { tool } from 'ai';
import { z } from 'zod';

export const helmTemplateTools = {
  helm_template: tool({
    description: 'Render a Helm chart template to preview the resulting YAML',
    parameters: z.object({
      chartPath: z.string(),
      valuesFile: z.string().optional(),
    }),
    execute: async ({ chartPath, valuesFile }) => {
      const result = await executeHelmTemplate(chartPath, valuesFile);
      return result;
    },
  }),

  helm_lint: tool({
    description: 'Validate a Helm chart for errors and best practices',
    parameters: z.object({
      chartPath: z.string(),
    }),
    execute: async ({ chartPath }) => {
      const result = await executeHelmLint(chartPath);
      return result;
    },
  }),
};
```

### System Prompts

System prompts are defined in lib/llm/system-prompts.ts and follow the pattern from the original Chartsmith implementation:

- **commonSystemPrompt**: Base instructions for all interactions
- **chatOnlySystemPrompt**: For conversational questions
- **initialPlanSystemPrompt**: For creating new charts
- **updatePlanSystemPrompt**: For modifying existing charts

Reference: See _docs/required-reading.md for links to original Chartsmith prompts

### Message Streaming

The application uses Vercel AI SDK's streaming capabilities to provide real-time feedback:

1. Server Action initiates stream via streamText()
2. Stream is returned to client as ReadableStream
3. Client consumes stream using useChat hook
4. UI updates incrementally as tokens arrive
5. Tool executions are reflected in stream
6. Final message persisted to database on completion

## State Management

### Jotai Atoms Pattern

The application uses Jotai for client-side state management with atomic state updates:

```typescript
// atoms/workspace.ts
export const workspaceAtom = atom<Workspace | null>(null);
export const messagesAtom = atom<Message[]>([]);
export const currentFileAtom = atom<string | null>(null);

// Derived atoms
export const messageByIdAtom = atom((get) => {
  const messages = get(messagesAtom);
  return (id: string) => messages.find(m => m.id === id);
});

export const filesAtom = atom((get) => {
  const workspace = get(workspaceAtom);
  return workspace?.files || [];
});
```

### State Flow

1. Server Components fetch initial data
2. Data passed to client components via props
3. Client components initialize Jotai atoms
4. User interactions update atoms
5. Server Actions called for persistence
6. Atoms updated with server response
7. Components re-render based on atom changes

## Helm Integration

### Architecture Decision

The application uses nodejs-helm as a wrapper around the Helm CLI binary. This approach:

- Pros: Full Helm feature compatibility, official behavior
- Cons: Requires Helm binary in deployment environment

### Container Configuration

The Docker image must include the Helm binary:

```dockerfile
FROM node:18-alpine

# Install Helm
RUN apk add --no-cache curl && \
    curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | sh

# Application setup
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run build

EXPOSE 3000
CMD ["npm", "start"]
```

### Helm Operations

All Helm operations are executed through lib/helm/operations.ts:

```typescript
// lib/helm/operations.ts
import { Helm } from 'nodejs-helm';

const helm = new Helm();

export async function helmTemplate(
  chartPath: string,
  valuesPath?: string
): Promise<string> {
  const args = ['template', chartPath];
  if (valuesPath) {
    args.push('-f', valuesPath);
  }

  const result = await helm.execHelm(args);
  return result.stdout;
}

export async function helmLint(chartPath: string): Promise<LintResult> {
  const result = await helm.execHelm(['lint', chartPath]);
  return parseLintOutput(result.stdout);
}
```

## Authentication & Authorization

### Authentication Strategy

- NextAuth.js for authentication
- Support for OAuth providers (Google, GitHub)
- Session-based authentication
- JWT tokens for API authentication

### Authorization Model

- Users own workspaces
- Workspace-level permissions (future: sharing)
- Row-level security in database queries

## Performance Considerations

### Optimization Strategies

1. **Server-Side Rendering**: Use RSC for initial page loads
2. **Code Splitting**: Lazy load Monaco Editor and heavy components
3. **Database Indexing**: Indexes on workspace_id and created_at
4. **Streaming Responses**: Improve perceived performance
5. **Edge Caching**: Static assets on CDN
6. **Connection Pooling**: PostgreSQL connection pool

### Performance Targets

- Initial page load: < 2 seconds
- Time to first token (streaming): < 500ms
- Helm template execution: < 3 seconds
- File save operation: < 200ms

## Security

### Security Measures

1. **Input Validation**: Zod schemas for all inputs
2. **SQL Injection Prevention**: Parameterized queries only
3. **XSS Prevention**: React auto-escaping, CSP headers
4. **CSRF Protection**: NextAuth CSRF tokens
5. **Rate Limiting**: API rate limiting per user
6. **Secrets Management**: Environment variables only
7. **Helm Command Sanitization**: Whitelist allowed commands

### Sensitive Operations

Helm operations that modify cluster state are:
- Logged for audit trail
- Require explicit user confirmation
- Execute in dry-run mode by default
- Validated before execution

## Deployment

### Environment Variables

Required environment variables:

```bash
# Database
DATABASE_URL=postgresql://user:pass@host:5432/dbname

# OpenAI
OPENAI_API_KEY=sk-...

# NextAuth
NEXTAUTH_URL=https://chartsmith.example.com
NEXTAUTH_SECRET=random-secret-string

# OAuth (optional)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
```

### Deployment Targets

#### Vercel (Recommended)
- Automatic deployments from git
- Vercel Postgres for database
- Edge network for global performance
- Built-in preview deployments

#### Docker Container
- Self-hosted option
- Requires PostgreSQL instance
- Requires Helm binary in image
- Suitable for air-gapped environments

### Database Migrations

Migrations are managed via SQL scripts in db/migrations/:

```bash
# Run migrations
npm run db:migrate

# Rollback
npm run db:rollback
```

## Testing Strategy

### Unit Tests
- Jest for business logic testing
- Focus on lib/* functions
- Mock external dependencies (database, OpenAI, Helm)

### Integration Tests
- Test Server Actions with real database (test instance)
- Test Helm operations with mock charts

### End-to-End Tests
- Playwright for full user flows
- Test critical paths: create workspace, chat, edit files, execute Helm
- Run against staging environment

### AI Testing
- Prompt evaluation suite
- Compare outputs across LLM versions
- Regression testing for common user queries

## Monitoring & Observability

### Logging
- Structured logging via lib/utils/logger.ts
- Log levels: debug, info, warn, error
- Include request IDs for tracing

### Metrics
- LLM token usage per workspace
- Helm operation success/failure rates
- User activity metrics
- Performance metrics (response times)

### Error Tracking
- Sentry or similar for error tracking
- User-facing error messages
- Internal error details in logs

## Scalability Considerations

### Current Architecture Limitations
- Single Next.js instance
- Database connection pool limits
- Synchronous Helm operations

### Future Scalability Enhancements
1. Horizontal scaling of Next.js instances
2. Background job queue for Helm operations
3. Workspace file caching layer
4. Database read replicas
5. LLM response caching

## Migration from Original Chartsmith

### Key Changes

| Component | Original | New Architecture |
|-----------|----------|------------------|
| AI SDK | @anthropic-ai/sdk | Vercel AI SDK + OpenAI |
| LLM Provider | Anthropic Claude | OpenAI GPT-4 Turbo |
| Backend | Go worker | Next.js Server Actions |
| Real-time | Centrifugo | Vercel AI SDK streaming |
| Job Queue | PostgreSQL notify | Server Actions (sync) |
| Helm Integration | Go native | nodejs-helm wrapper |

### Migration Complexity

- High: LLM integration and tool calling
- Medium: Chat UI and state management
- Low: Database schema (minimal changes)
- Low: Authentication (same pattern)

### Backward Compatibility

Not required - this is a new implementation inspired by original Chartsmith.

## References

- Original Chartsmith: https://github.com/replicatedhq/chartsmith
- Vercel AI SDK Docs: https://ai-sdk.dev/docs
- Next.js App Router: https://nextjs.org/docs/app
- Helm Documentation: https://helm.sh/docs

## Cross-References

- Task breakdown: See _docs/task-list.md
- Development guidelines: See _docs/best-practices.md
- Learning resources: See _docs/required-reading.md
- Progress tracking: See _docs/task-tracker.md
