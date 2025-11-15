# Technical Context: Chartsmith

**Last Updated**: 2025-11-15

## Tech Stack

### Frontend
- **Framework**: Next.js 16.0.3 (App Router)
- **Language**: TypeScript 5.x (strict mode)
- **Styling**: Tailwind CSS 4.1 (CSS-based configuration)
- **State Management**: Jotai 2.15+
- **Code Editor**: Monaco Editor 0.52+
- **Markdown**: react-markdown 10.1+
- **Icons**: Lucide React 0.553+

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Next.js Server Actions (no separate backend)
- **Language**: TypeScript 5.x
- **Database**: PostgreSQL 15+
- **Database Library**: pg 8.16 (direct queries, no ORM)
- **AI SDK**: Vercel AI SDK 5.0+ (@ai-sdk/openai 2.0+)
- **LLM**: OpenAI GPT-4 Turbo

### Infrastructure
- **Hosting**: Vercel (recommended) or Docker
- **Database Hosting**: Vercel Postgres, Supabase, or self-hosted
- **CI/CD**: Not yet configured (planned: GitHub Actions)
- **Monitoring**: Not yet configured (planned: Vercel Analytics)

### Kubernetes/Helm
- **Helm Integration**: nodejs-helm 0.3.1 (CLI wrapper)
- **Kubernetes Client**: @kubernetes/client-node 1.4.0
- **Requirement**: Helm 3.x binary must be in PATH

### Testing
- **Unit Tests**: Jest 30.2+ with ts-jest
- **E2E Tests**: Playwright 1.56+
- **Testing Library**: @testing-library/react 16.3+
- **Coverage**: Not yet configured

---

## Development Setup

### Prerequisites
- Node.js 18+
- npm 9+
- PostgreSQL 15+ (or use Docker Compose)
- Helm 3.x (for Helm operations)
- OpenAI API key

### Installation
```bash
# Navigate to app directory
cd chartsmith-app

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your actual values

# Start development server
npm run dev
```

### Using Docker Compose
```bash
# From project root
docker-compose up

# Application: http://localhost:3000
# PostgreSQL: localhost:5432
```

### Environment Variables
```bash
# Required
DATABASE_URL=postgresql://user:password@localhost:5432/chartsmith
OPENAI_API_KEY=sk-your-actual-key
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-random-secret-string

# Optional (OAuth)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
```

---

## Dependencies

### Core Production Dependencies
- `next@16.0.3` - React framework with App Router
- `react@19.2.0` & `react-dom@19.2.0` - UI library
- `ai@5.0.93` - Vercel AI SDK core
- `@ai-sdk/openai@2.0.67` - OpenAI provider for AI SDK
- `zod@4.1.12` - Runtime type validation
- `pg@8.16.3` - PostgreSQL client
- `jotai@2.15.1` - State management
- `next-auth@5.0.0-beta.30` - Authentication
- `nodejs-helm@0.3.1` - Helm CLI wrapper
- `@kubernetes/client-node@1.4.0` - Kubernetes API client
- `@monaco-editor/react@4.7.0` - Code editor
- `react-markdown@10.1.0` - Markdown rendering
- `tailwindcss@4.1.17` - CSS framework
- `@tailwindcss/typography@0.5.19` - Typography plugin

### Development Dependencies
- `typescript@5.x` - Type checking
- `@types/*` - Type definitions
- `eslint@9` & `eslint-config-next` - Linting
- `prettier@3.6.2` - Code formatting
- `jest@30.2.0` & `ts-jest@29.4.5` - Unit testing
- `@playwright/test@1.56.1` - E2E testing

### Why We Chose These

**Vercel AI SDK**: Provides unified interface for LLM providers, built-in streaming, and excellent Next.js integration

**Next.js Server Actions**: Eliminates need for separate API layer, type-safe client-server communication

**Jotai**: Lightweight state management with atomic updates, no Provider boilerplate

**Direct pg library**: Simple, performant, no ORM overhead for our use case

**Tailwind CSS v4**: Modern CSS-based configuration, better performance

**nodejs-helm**: Wrapper around Helm CLI, full feature compatibility

---

## Technical Constraints

### Performance Requirements
- Initial page load: < 2 seconds
- Time to first AI token (streaming): < 500ms
- Helm operation completion: < 3 seconds
- 99.9% uptime target

### Platform Constraints
- Desktop browsers: Chrome, Firefox, Safari, Edge (latest 2 versions)
- Mobile responsive: Not in MVP (desktop-first)
- Offline support: No (requires API connection)
- Helm binary: Must be present in deployment environment

### Security Requirements
- Authentication: OAuth only (Google, GitHub via NextAuth.js)
- Authorization: Row-level (users access only their workspaces)
- Input validation: Zod schemas for all user inputs
- SQL injection: Prevented via parameterized queries
- Command injection: Helm paths sanitized (whitelist approach)

---

## Build & Deployment

### Build Process
```bash
# Type check
npm run type-check

# Lint
npm run lint

# Build for production
npm run build

# Start production server
npm run start
```

### Deployment (Vercel)
1. Push to GitHub
2. Import project in Vercel dashboard
3. Configure environment variables (see .env.example)
4. Deploy automatically on push to main

### Deployment (Docker)
```bash
# Build production image
docker build -f chartsmith-app/Dockerfile.dev -t chartsmith-app .

# Run with docker-compose
docker-compose up -d
```

### Environments
- **Development**: http://localhost:3000
- **Staging**: Not yet configured
- **Production**: Not yet deployed

---

## Project Structure Status

### Completed Setup
- ✅ Next.js project initialized
- ✅ TypeScript configured (strict mode)
- ✅ Tailwind CSS configured
- ✅ ESLint and Prettier configured
- ✅ Directory structure created
- ✅ Environment variables set up
- ✅ Utility files created (logger, errors, cn)
- ✅ Docker Compose configuration
- ✅ Package.json scripts configured
- ✅ Build verification passed
- ✅ Database schema designed (4 core tables)
- ✅ Database connection module with pooling
- ✅ Migration system with tracking
- ✅ Seed data script
- ✅ TypeScript type definitions for all DB entities
- ✅ Query helper functions (domain-specific)
- ✅ Health check utilities
- ✅ Database testing utilities
- ✅ Database documentation (README, QUICKSTART, BACKUP)

### Not Yet Implemented
- ❌ Authentication (NextAuth setup)
- ❌ Workspace CRUD operations (Server Actions)
- ❌ AI integration (Vercel AI SDK)
- ❌ Helm integration
- ❌ Chat UI components
- ❌ File management UI
- ❌ Testing infrastructure (Jest/Playwright)
- ❌ CI/CD pipeline
- ❌ Production deployment

---

## Troubleshooting

### Common Issues

#### Issue 1: Tailwind classes not applying
**Cause**: Tailwind v4 uses CSS-based configuration
**Solution**: Check app/globals.css has `@import "tailwindcss"`

#### Issue 2: TypeScript errors about jsx
**Cause**: Next.js auto-configures jsx setting
**Solution**: Let Next.js manage tsconfig.json jsx setting (it will use react-jsx)

#### Issue 3: Module not found errors
**Cause**: Import paths using @/* alias
**Solution**: Ensure tsconfig.json has paths: `"@/*": ["./*"]`

#### Issue 4: Database connection fails
**Cause**: DATABASE_URL not set or PostgreSQL not running
**Solution**:
- Verify .env.local exists with DATABASE_URL
- Start PostgreSQL: `docker-compose up db`
- Check connection string format

#### Issue 5: npm install fails
**Cause**: Node version too old
**Solution**: Use Node.js 18 or higher (`node --version`)
