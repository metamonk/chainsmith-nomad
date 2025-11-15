# Chartsmith

An AI-powered tool that helps developers build better Helm charts for Kubernetes.

## Overview

Chartsmith uses OpenAI GPT-4 (via Vercel AI SDK) to provide an intelligent conversational interface for creating, modifying, and optimizing Helm charts. Built with Next.js 15, TypeScript, and modern web technologies.

## Architecture

See [_docs/architecture.md](_docs/architecture.md) for detailed system architecture and design decisions.

## Prerequisites

- Node.js 18+
- npm 9+
- PostgreSQL 15+ (or use Docker Compose)
- Helm 3.x (for Helm operations)
- OpenAI API key

## Quick Start

### Using Docker Compose (Recommended)

```bash
# Clone the repository
git clone <repo-url>
cd chartsmith

# Start services
docker-compose up
```

The application will be available at http://localhost:3000

### Local Development

```bash
# Navigate to app directory
cd chartsmith-app

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your values

# Run database migrations (requires PostgreSQL running)
npm run db:migrate

# Start development server
npm run dev
```

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

```bash
# Required
DATABASE_URL=postgresql://user:password@localhost:5432/chartsmith
OPENAI_API_KEY=sk-your-key-here
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-here

# Optional (for OAuth)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
```

## Project Structure

```
chartsmith/
├── chartsmith-app/          # Next.js application
│   ├── app/                 # App Router pages
│   ├── components/          # React components
│   ├── lib/                 # Business logic
│   │   ├── workspace/       # Workspace operations
│   │   ├── llm/            # AI integration
│   │   ├── helm/           # Helm operations
│   │   └── data/           # Database layer
│   ├── atoms/              # Jotai state atoms
│   ├── db/                 # Database scripts
│   └── tests/              # Tests
├── _docs/                  # Documentation
│   ├── architecture.md     # System architecture
│   ├── task-list.md       # Development tasks
│   ├── best-practices.md  # Coding standards
│   └── required-reading.md # Learning resources
└── docker-compose.yml     # Docker services
```

## Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run format       # Format code with Prettier
npm run type-check   # TypeScript type checking
npm run test         # Run unit tests
npm run test:e2e     # Run end-to-end tests
npm run db:migrate   # Run database migrations
npm run db:seed      # Seed database with test data
```

### Running Tests

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Watch mode
npm run test:watch
```

## Documentation

- [Architecture](_docs/architecture.md) - System design and technical decisions
- [Task List](_docs/task-list.md) - Development roadmap
- [Best Practices](_docs/best-practices.md) - Coding standards and patterns
- [Required Reading](_docs/required-reading.md) - Essential learning resources
- [Task Tracker](_docs/task-tracker.md) - Progress tracking

## Technology Stack

### Frontend
- Next.js 15 (App Router)
- React 19
- TypeScript
- Tailwind CSS
- Jotai (state management)
- Monaco Editor

### Backend
- Next.js Server Actions
- PostgreSQL
- Vercel AI SDK
- OpenAI GPT-4 Turbo

### Infrastructure
- Docker & Docker Compose
- Vercel (deployment)
- PostgreSQL
- Helm CLI

## Key Features

- Conversational AI interface for Helm chart creation
- Real-time streaming responses
- Monaco code editor with YAML syntax highlighting
- Helm template rendering and validation
- Workspace management with revision history
- File management and diff viewing

## Contributing

1. Read [_docs/best-practices.md](_docs/best-practices.md)
2. Follow the task list in [_docs/task-list.md](_docs/task-list.md)
3. Update [_docs/task-tracker.md](_docs/task-tracker.md) with progress
4. Write tests for new features
5. Ensure all tests pass before submitting PR

## Deployment

See [_docs/task-list/10-deployment.md](_docs/task-list/10-deployment.md) for deployment instructions.

### Vercel Deployment

1. Push to GitHub
2. Import project in Vercel
3. Configure environment variables
4. Deploy

## Troubleshooting

### Database Connection Issues

```bash
# Check if PostgreSQL is running
docker-compose ps

# View logs
docker-compose logs db
```

### Helm Binary Not Found

Ensure Helm is installed:
```bash
helm version
```

Install Helm if needed:
```bash
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
```

## License

[Add license information]

## Support

For issues and questions:
- Create an issue in the repository
- See documentation in `_docs/`
- Check [_docs/required-reading.md](_docs/required-reading.md) for learning resources
