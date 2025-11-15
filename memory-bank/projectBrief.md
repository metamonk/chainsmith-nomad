# Project Brief: Chartsmith

**Version**: 1.0
**Last Updated**: 2025-11-15

## Project Overview

### What We're Building
An AI-powered web application that helps developers create, modify, and optimize Helm charts for Kubernetes through an intelligent conversational interface powered by OpenAI GPT-4.

### Core Problem
Creating and maintaining production-ready Helm charts requires deep Kubernetes and Helm expertise. Developers struggle with chart structure, best practices, templating syntax, and validating configurations. Current tools lack intelligent assistance and context-aware suggestions.

### Target Users
- DevOps engineers creating Helm charts
- Kubernetes developers maintaining charts
- Platform engineers standardizing deployments
- Teams migrating applications to Kubernetes

### Success Criteria
- Users can create a valid Helm chart through conversation in under 5 minutes
- AI successfully generates charts following Helm best practices
- helm template and helm lint operations execute with >95% success rate
- Users rate the experience 4.5/5 or higher
- System handles concurrent users with <2s response time

---

## MVP Scope

### Must Have
- User authentication via OAuth (Google, GitHub)
- Workspace creation and management
- AI chat interface with streaming responses
- Helm template execution and validation
- Helm lint for chart quality checks
- File tree browser and code editor
- YAML syntax highlighting
- Conversation history persistence
- Basic error handling and user feedback

### Explicitly Out of Scope
- Workspace sharing/collaboration (post-MVP)
- Real-time multi-user editing (post-MVP)
- Git integration (post-MVP)
- Actual chart deployment to clusters (post-MVP)
- Advanced Helm operations (rollback, history) (post-MVP)
- File upload/download (post-MVP)
- Custom LLM model selection (post-MVP)
- Advanced code completion (post-MVP)
- Chart marketplace integration (post-MVP)
- Mobile responsive design (desktop-first MVP)

---

## Technical Constraints

### Performance Targets
- Initial page load: <2 seconds
- Time to first AI token: <500ms
- Helm operation completion: <3 seconds
- 99.9% uptime target

### Platform Requirements
- Desktop browsers (Chrome, Firefox, Safari, Edge)
- PostgreSQL 15+ for data storage
- Node.js 18+ runtime environment
- Helm 3.x binary required for operations

### Dependencies
- OpenAI API (GPT-4 Turbo)
- Vercel AI SDK for LLM integration
- Next.js 15+ for application framework
- PostgreSQL database
- Helm CLI binary

### Security Requirements
- OAuth authentication only (no password storage)
- Input validation on all user data
- SQL injection prevention via parameterized queries
- Helm command sanitization (whitelist approach)
- Environment variable management for secrets

---

## Project Timeline

- **MVP Target**: 4-5 weeks
- **Key Milestones**:
  - Week 1: Foundation (project setup, database, auth)
  - Week 2: Core Infrastructure (workspace, AI integration)
  - Week 3: Helm Operations (integration, file management)
  - Week 4-5: Testing, polish, deployment

---

## Technical Approach

### Architecture
- Next.js 15 App Router (unified TypeScript codebase)
- Server Actions for data mutations (no separate API routes)
- Vercel AI SDK for LLM integration
- OpenAI GPT-4 Turbo as LLM provider
- Jotai for client-side state management
- PostgreSQL with direct pg library
- nodejs-helm wrapper for Helm operations

### Key Architectural Decisions
1. **Full Next.js Migration**: Use Server Actions instead of separate Go backend
2. **Vercel AI SDK**: Replace direct Anthropic SDK with Vercel AI SDK + OpenAI
3. **Unified TypeScript**: Entire codebase in TypeScript for consistency
4. **Helm CLI Wrapper**: Use nodejs-helm wrapper (requires Helm binary in container)
5. **Simplicity First**: Avoid microservices, minimize external dependencies

---

## Project Context

This project is inspired by the original Chartsmith (https://github.com/replicatedhq/chartsmith) but built from scratch with a modernized tech stack. We're migrating from:
- Anthropic Claude → OpenAI GPT-4
- Direct SDK usage → Vercel AI SDK
- Go backend → Next.js Server Actions
- Custom chat UI → Vercel AI SDK UI hooks
- Centrifugo → Native streaming

The goal is a simpler, more maintainable architecture while preserving core functionality.
