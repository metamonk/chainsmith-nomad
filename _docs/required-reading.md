# Required Reading for Chartsmith Development

## Document Purpose

This document provides a curated list of resources essential for understanding the technologies, patterns, and concepts used in Chartsmith development. These resources will help developers onboard quickly and stay current with best practices.

## Priority Levels

- **Critical**: Must read before starting development
- **High**: Read within first week
- **Medium**: Read as needed for specific tasks
- **Low**: Reference material for specific scenarios

---

## Critical Reading

### Next.js 15 Documentation

**Priority**: Critical
**URL**: https://nextjs.org/docs

**Key Sections**:
- App Router fundamentals
- Server Components vs Client Components
- Server Actions and Mutations
- Data Fetching patterns
- Caching and Revalidation

**Why**: Core framework for the entire application

### Vercel AI SDK Documentation

**Priority**: Critical
**URL**: https://ai-sdk.dev/docs

**Key Sections**:
- Introduction and Core Concepts
- AI SDK Core (streamText, generateText)
- AI SDK UI (useChat hook)
- Tool Calling
- Streaming Responses

**Why**: Primary AI integration layer

### TypeScript Documentation

**Priority**: Critical
**URL**: https://www.typescriptlang.org/docs/

**Key Sections**:
- Everyday Types
- Type Narrowing
- Generics
- Type Manipulation

**Why**: Entire codebase is TypeScript

---

## High Priority Reading

### Jotai Documentation

**Priority**: High
**URL**: https://jotai.org/docs/introduction

**Key Sections**:
- Core concepts
- Primitive atoms
- Derived atoms
- Atom with write function
- Integration with Next.js

**Why**: State management solution

### PostgreSQL Documentation

**Priority**: High
**URL**: https://www.postgresql.org/docs/15/index.html

**Key Sections**:
- SQL Syntax
- Indexes
- Transactions
- Performance Tips

**Why**: Database layer

### Helm Documentation

**Priority**: High
**URL**: https://helm.sh/docs/

**Key Sections**:
- Chart Template Guide
- Chart Best Practices
- Using Helm
- Helm Commands Reference

**Why**: Core domain knowledge for the application

### Kubernetes Concepts

**Priority**: High
**URL**: https://kubernetes.io/docs/concepts/

**Key Sections**:
- Workloads
- Services
- Storage
- Configuration

**Why**: Understanding what Helm charts deploy

---

## Medium Priority Reading

### React 19 Documentation

**Priority**: Medium
**URL**: https://react.dev/

**Key Sections**:
- Describing the UI
- Adding Interactivity
- Managing State
- React Server Components

**Why**: UI layer framework

### NextAuth.js v5 (Beta) Documentation

**Priority**: Medium
**URL**: https://authjs.dev/

**Key Sections**:
- Getting Started with Next.js
- OAuth Providers
- Session Management
- Middleware

**Why**: Authentication implementation

### Tailwind CSS Documentation

**Priority**: Medium
**URL**: https://tailwindcss.com/docs

**Key Sections**:
- Utility-First Fundamentals
- Responsive Design
- Dark Mode
- Customization

**Why**: Styling framework

### Zod Documentation

**Priority**: Medium
**URL**: https://zod.dev/

**Key Sections**:
- Basic Usage
- Primitives
- Objects
- Type Inference

**Why**: Runtime type validation

---

## Low Priority / Reference

### Monaco Editor Documentation

**Priority**: Low
**URL**: https://microsoft.github.io/monaco-editor/

**When Needed**: Working on code editor features

### React Markdown Documentation

**Priority**: Low
**URL**: https://github.com/remarkjs/react-markdown

**When Needed**: Working on chat message rendering

### Playwright Documentation

**Priority**: Low
**URL**: https://playwright.dev/

**When Needed**: Writing end-to-end tests

### Jest Documentation

**Priority**: Low
**URL**: https://jestjs.io/docs/getting-started

**When Needed**: Writing unit tests

---

## Project-Specific Resources

### Original Chartsmith Repository

**Priority**: High
**URL**: https://github.com/replicatedhq/chartsmith

**Key Files to Review**:
- `ARCHITECTURE.md` - Original architecture
- `chartsmith-app/ARCHITECTURE.md` - Frontend architecture
- `pkg/llm/system.go` - System prompts
- `pkg/llm/plan.go` - LLM integration patterns
- `chartsmith-app/lib/workspace/chat.ts` - Chat implementation
- `chartsmith-app/components/ChatMessage.tsx` - UI patterns

**Why**: Reference implementation and inspiration

### Chartsmith Documentation Files (This Project)

**Priority**: Critical
**Location**: `_docs/` directory

**Files**:
- `architecture.md` - System architecture
- `task-list.md` - Development roadmap
- `best-practices.md` - Coding standards
- `task-tracker.md` - Progress tracking

**Why**: Project-specific implementation details

---

## Video Resources

### Vercel AI SDK Introduction

**Priority**: High
**URL**: https://vercel.com/academy/ai-sdk
**Duration**: ~2 hours
**Topics**: AI SDK fundamentals, tool calling, streaming

### Next.js App Router

**Priority**: Critical
**URL**: https://www.youtube.com/watch?v=gSSsZReIFRk (or similar official tutorials)
**Duration**: ~30 minutes
**Topics**: App Router vs Pages Router, Server Components

### Jotai State Management

**Priority**: Medium
**URL**: https://www.youtube.com/watch?v=_ISAA_Jt9kI (or similar)
**Duration**: ~20 minutes
**Topics**: Atom-based state management

---

## Articles and Blog Posts

### Streaming AI Responses in Next.js

**Priority**: High
**URL**: Search for "streaming openai responses nextjs vercel ai sdk" for latest articles
**Topics**: Implementation patterns for streaming

### Next.js Server Actions Best Practices

**Priority**: High
**URL**: https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations
**Topics**: When and how to use Server Actions

### PostgreSQL Connection Pooling

**Priority**: Medium
**URL**: https://node-postgres.com/features/pooling
**Topics**: Connection pool configuration

---

## OpenAI Resources

### OpenAI API Documentation

**Priority**: High
**URL**: https://platform.openai.com/docs/api-reference

**Key Sections**:
- Chat Completions
- Streaming
- Function Calling (similar to tool calling)
- Error Codes

**Why**: Understanding the underlying LLM API

### OpenAI Best Practices

**Priority**: Medium
**URL**: https://platform.openai.com/docs/guides/prompt-engineering

**Key Sections**:
- Prompt Engineering
- Safety Best Practices
- Rate Limits

**Why**: Optimizing AI interactions

---

## Community Resources

### Next.js Discord

**URL**: https://discord.gg/nextjs
**Use Case**: Questions about Next.js patterns

### Vercel Discord

**URL**: https://discord.gg/vercel
**Use Case**: AI SDK questions and support

### Stack Overflow Tags

**Relevant Tags**:
- `next.js`
- `vercel-ai-sdk`
- `postgresql`
- `typescript`
- `helm`
- `kubernetes`

---

## Learning Path

### Week 1: Foundations
1. Next.js 15 App Router documentation
2. TypeScript basics (if needed)
3. Vercel AI SDK introduction
4. Project architecture.md

### Week 2: Core Technologies
1. Jotai state management
2. PostgreSQL fundamentals
3. NextAuth.js setup
4. Helm and Kubernetes basics

### Week 3: Advanced Topics
1. AI tool calling patterns
2. Streaming implementations
3. Performance optimization
4. Testing strategies

### Week 4: Specialization
1. Focus on assigned task chunks
2. Deep dive into relevant documentation
3. Review original Chartsmith implementation
4. Study best practices

---

## Staying Current

### Release Notes to Monitor

1. **Next.js Releases**
   - URL: https://github.com/vercel/next.js/releases
   - Frequency: Monthly
   - Why: Breaking changes and new features

2. **Vercel AI SDK Releases**
   - URL: https://github.com/vercel/ai/releases
   - Frequency: Weekly
   - Why: New providers, features, bug fixes

3. **OpenAI API Updates**
   - URL: https://platform.openai.com/docs/changelog
   - Frequency: Ongoing
   - Why: Model updates, API changes

4. **React Releases**
   - URL: https://react.dev/blog
   - Frequency: Quarterly
   - Why: Major version updates

### Blogs to Follow

1. **Vercel Blog**
   - URL: https://vercel.com/blog
   - Topics: Next.js, AI, deployment

2. **OpenAI Blog**
   - URL: https://openai.com/blog
   - Topics: Model updates, new features

3. **Kubernetes Blog**
   - URL: https://kubernetes.io/blog/
   - Topics: K8s updates, best practices

---

## Troubleshooting Resources

### Common Issues and Solutions

**Next.js Server Components Error**
- Resource: https://nextjs.org/docs/messages/
- Search for specific error codes

**Vercel AI SDK Integration Issues**
- Resource: https://github.com/vercel/ai/discussions
- Community discussions and solutions

**PostgreSQL Connection Issues**
- Resource: https://node-postgres.com/
- Connection string formats, pooling config

**Helm Errors**
- Resource: https://helm.sh/docs/faq/
- Common Helm issues and solutions

---

## Quick Reference Cheat Sheets

### Next.js App Router
- https://nextjs.org/docs/app/building-your-application/routing

### Tailwind CSS
- https://tailwindcss.com/docs/utility-first

### PostgreSQL SQL
- https://www.postgresql.org/docs/15/sql-commands.html

### Helm Commands
- https://helm.sh/docs/helm/

---

## Notes

- Bookmark all critical and high priority resources
- Set up RSS feeds for blogs and release notes
- Join relevant Discord communities for real-time help
- Contribute back to discussions when you solve problems
- Update this list as new resources are discovered
- Share useful findings with the team

## Cross-References

- Architecture: _docs/architecture.md
- Best Practices: _docs/best-practices.md
- Task List: _docs/task-list.md
- Task Tracker: _docs/task-tracker.md
