# Task Chunk 01: Project Setup

## Overview

Establish the foundational project structure, dependencies, and development environment for Chartsmith.

## Dependencies

- None (starting from scratch)

## Related Chunks

- Feeds into: All subsequent chunks
- See also: _docs/architecture.md for architectural decisions

## Tasks

### 1.1 Initialize Next.js Project

**Description**: Create new Next.js project with TypeScript and App Router

**Steps**:
1. Run `npx create-next-app@latest chartsmith-app`
2. Select options:
   - TypeScript: Yes
   - ESLint: Yes
   - Tailwind CSS: Yes
   - `src/` directory: No (use app router at root)
   - App Router: Yes
   - Import alias: `@/*`
3. Verify project structure created

**Acceptance Criteria**:
- [ ] Next.js project initializes successfully
- [ ] Development server runs with `npm run dev`
- [ ] TypeScript compilation works
- [ ] No errors in console

### 1.2 Configure Package.json

**Description**: Add all required dependencies for the project

**Steps**:
1. Add AI SDK dependencies:
   ```bash
   npm install ai @ai-sdk/openai zod
   ```
2. Add database dependencies:
   ```bash
   npm install pg @types/pg
   ```
3. Add authentication dependencies:
   ```bash
   npm install next-auth@beta
   ```
4. Add state management:
   ```bash
   npm install jotai
   ```
5. Add UI dependencies:
   ```bash
   npm install @radix-ui/react-toast @monaco-editor/react react-markdown lucide-react class-variance-authority clsx tailwind-merge
   ```
6. Add Helm integration:
   ```bash
   npm install nodejs-helm @kubernetes/client-node
   ```
7. Add development dependencies:
   ```bash
   npm install -D @types/node @testing-library/react @playwright/test jest jest-environment-node ts-jest
   ```

**Acceptance Criteria**:
- [ ] All dependencies install without errors
- [ ] package.json has all required dependencies
- [ ] No peer dependency warnings
- [ ] Lock file generated

### 1.3 Configure TypeScript

**Description**: Set up strict TypeScript configuration

**Steps**:
1. Update tsconfig.json with strict settings:
   ```json
   {
     "compilerOptions": {
       "target": "ES2020",
       "lib": ["dom", "dom.iterable", "esnext"],
       "allowJs": true,
       "skipLibCheck": true,
       "strict": true,
       "forceConsistentCasingInFileNames": true,
       "noEmit": true,
       "esModuleInterop": true,
       "module": "esnext",
       "moduleResolution": "bundler",
       "resolveJsonModule": true,
       "isolatedModules": true,
       "jsx": "preserve",
       "incremental": true,
       "plugins": [{ "name": "next" }],
       "paths": {
         "@/*": ["./*"]
       }
     },
     "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
     "exclude": ["node_modules"]
   }
   ```
2. Verify compilation works

**Acceptance Criteria**:
- [ ] TypeScript compiles without errors
- [ ] Strict mode enabled
- [ ] Path aliases work
- [ ] IDE autocomplete functional

### 1.4 Configure Tailwind CSS

**Description**: Set up Tailwind with custom configuration

**Steps**:
1. Update tailwind.config.ts:
   ```typescript
   import type { Config } from "tailwindcss";

   const config: Config = {
     content: [
       "./pages/**/*.{js,ts,jsx,tsx,mdx}",
       "./components/**/*.{js,ts,jsx,tsx,mdx}",
       "./app/**/*.{js,ts,jsx,tsx,mdx}",
     ],
     theme: {
       extend: {},
     },
     plugins: [require("@tailwindcss/typography")],
   };
   export default config;
   ```
2. Install typography plugin:
   ```bash
   npm install -D @tailwindcss/typography
   ```
3. Test Tailwind classes in a component

**Acceptance Criteria**:
- [ ] Tailwind classes apply correctly
- [ ] Dark mode support works
- [ ] Typography plugin functional
- [ ] No CSS conflicts

### 1.5 Set Up ESLint and Prettier

**Description**: Configure code quality tools

**Steps**:
1. Update .eslintrc.json:
   ```json
   {
     "extends": ["next/core-web-vitals", "next/typescript"],
     "rules": {
       "@typescript-eslint/no-unused-vars": "error",
       "@typescript-eslint/no-explicit-any": "warn"
     }
   }
   ```
2. Create .prettierrc:
   ```json
   {
     "semi": true,
     "trailingComma": "es5",
     "singleQuote": false,
     "printWidth": 100,
     "tabWidth": 2
   }
   ```
3. Add lint script to package.json:
   ```json
   {
     "scripts": {
       "lint": "next lint --fix",
       "format": "prettier --write \"**/*.{ts,tsx,md}\""
     }
   }
   ```

**Acceptance Criteria**:
- [ ] ESLint runs without errors
- [ ] Prettier formats code correctly
- [ ] IDE integration works
- [ ] Pre-commit hooks optional but recommended

### 1.6 Create Directory Structure

**Description**: Set up the project directory structure per architecture.md

**Steps**:
1. Create directories:
   ```bash
   mkdir -p app/auth/login app/auth/signup app/workspace app/workspaces
   mkdir -p components/ui
   mkdir -p atoms
   mkdir -p lib/workspace/actions lib/llm lib/helm lib/data lib/utils
   mkdir -p db/migrations
   mkdir -p tests/unit tests/e2e
   mkdir -p public
   ```
2. Create placeholder .gitkeep files in empty directories

**Acceptance Criteria**:
- [ ] All directories created
- [ ] Structure matches _docs/architecture.md
- [ ] Git tracks directory structure
- [ ] No extraneous directories

### 1.7 Environment Variables Setup

**Description**: Create environment variable templates

**Steps**:
1. Create .env.example:
   ```env
   # Database
   DATABASE_URL=postgresql://user:password@localhost:5432/chartsmith

   # OpenAI
   OPENAI_API_KEY=sk-your-key-here

   # NextAuth
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your-secret-here

   # OAuth (Optional)
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   GITHUB_CLIENT_ID=
   GITHUB_CLIENT_SECRET=
   ```
2. Create .env.local (not committed)
3. Update .gitignore to exclude .env.local

**Acceptance Criteria**:
- [ ] .env.example exists and is committed
- [ ] .env.local exists and is gitignored
- [ ] All required variables documented
- [ ] No secrets in version control

### 1.8 Git Repository Setup

**Description**: Initialize git repository with proper configuration

**Steps**:
1. Verify .gitignore includes:
   ```
   node_modules/
   .next/
   .env.local
   .env
   dist/
   build/
   .DS_Store
   ```
2. Make initial commit:
   ```bash
   git add .
   git commit -m "chore: initialize Next.js project with TypeScript"
   ```

**Acceptance Criteria**:
- [ ] Git repository initialized
- [ ] .gitignore properly configured
- [ ] Initial commit made
- [ ] No sensitive files tracked

### 1.9 Create Utility Files

**Description**: Set up common utility functions

**Steps**:
1. Create lib/utils/logger.ts:
   ```typescript
   export const logger = {
     debug: (...args: any[]) => console.debug(...args),
     info: (...args: any[]) => console.info(...args),
     warn: (...args: any[]) => console.warn(...args),
     error: (...args: any[]) => console.error(...args),
   };
   ```
2. Create lib/utils/errors.ts:
   ```typescript
   export class AppError extends Error {
     constructor(
       message: string,
       public code: string,
       public statusCode: number = 500
     ) {
       super(message);
       this.name = "AppError";
     }
   }
   ```
3. Create lib/utils/cn.ts (className utility):
   ```typescript
   import { clsx, type ClassValue } from "clsx";
   import { twMerge } from "tailwind-merge";

   export function cn(...inputs: ClassValue[]) {
     return twMerge(clsx(inputs));
   }
   ```

**Acceptance Criteria**:
- [ ] Utility files created
- [ ] TypeScript compiles
- [ ] Functions are importable
- [ ] No runtime errors

### 1.10 Docker Development Setup

**Description**: Create Docker configuration for development

**Steps**:
1. Create Dockerfile.dev:
   ```dockerfile
   FROM node:18-alpine

   WORKDIR /app

   COPY package*.json ./
   RUN npm ci

   COPY . .

   EXPOSE 3000
   CMD ["npm", "run", "dev"]
   ```
2. Create docker-compose.yml:
   ```yaml
   version: '3.8'
   services:
     app:
       build:
         context: .
         dockerfile: Dockerfile.dev
       ports:
         - "3000:3000"
       volumes:
         - .:/app
         - /app/node_modules
       environment:
         - DATABASE_URL=postgresql://postgres:postgres@db:5432/chartsmith
       depends_on:
         - db

     db:
       image: postgres:15-alpine
       environment:
         POSTGRES_DB: chartsmith
         POSTGRES_USER: postgres
         POSTGRES_PASSWORD: postgres
       ports:
         - "5432:5432"
       volumes:
         - postgres_data:/var/lib/postgresql/data

   volumes:
     postgres_data:
   ```

**Acceptance Criteria**:
- [ ] Docker files created
- [ ] `docker-compose up` works
- [ ] App accessible at localhost:3000
- [ ] Database accessible

### 1.11 VS Code Configuration

**Description**: Add VS Code workspace settings

**Steps**:
1. Create .vscode/settings.json:
   ```json
   {
     "editor.formatOnSave": true,
     "editor.defaultFormatter": "esbenp.prettier-vscode",
     "editor.codeActionsOnSave": {
       "source.fixAll.eslint": true
     },
     "typescript.tsdk": "node_modules/typescript/lib",
     "typescript.enablePromptUseWorkspaceTsdk": true
   }
   ```
2. Create .vscode/extensions.json:
   ```json
   {
     "recommendations": [
       "dbaeumer.vscode-eslint",
       "esbenp.prettier-vscode",
       "bradlc.vscode-tailwindcss"
     ]
   }
   ```

**Acceptance Criteria**:
- [ ] VS Code settings configured
- [ ] Extensions recommended
- [ ] Auto-format works
- [ ] TypeScript intellisense works

### 1.12 Create README

**Description**: Create project README with setup instructions

**Steps**:
1. Create README.md at project root
2. Include sections:
   - Project overview
   - Prerequisites
   - Installation steps
   - Development workflow
   - Environment variables
   - Docker usage
   - Contributing guidelines

**Acceptance Criteria**:
- [ ] README.md exists
- [ ] Setup instructions clear
- [ ] All commands tested
- [ ] Links to documentation

### 1.13 Add Scripts to Package.json

**Description**: Configure useful npm scripts

**Steps**:
1. Add to package.json scripts:
   ```json
   {
     "scripts": {
       "dev": "next dev",
       "build": "next build",
       "start": "next start",
       "lint": "next lint --fix",
       "format": "prettier --write \"**/*.{ts,tsx,md}\"",
       "type-check": "tsc --noEmit",
       "test": "jest",
       "test:watch": "jest --watch",
       "test:e2e": "playwright test",
       "db:migrate": "node db/migrate.js",
       "db:seed": "node db/seed.js"
     }
   }
   ```

**Acceptance Criteria**:
- [ ] All scripts defined
- [ ] Scripts execute without errors
- [ ] Scripts documented in README
- [ ] CI/CD can use scripts

### 1.14 Create Component Templates

**Description**: Set up basic UI component structure

**Steps**:
1. Create components/ui/button.tsx (basic implementation)
2. Create components/ui/input.tsx
3. Create components/ui/card.tsx
4. Use Radix UI primitives where applicable

**Acceptance Criteria**:
- [ ] Base components created
- [ ] Components use Tailwind
- [ ] TypeScript types defined
- [ ] Components are reusable

### 1.15 Verify Project Setup

**Description**: Run all checks to ensure setup is complete

**Steps**:
1. Run `npm run lint` - should pass
2. Run `npm run type-check` - should pass
3. Run `npm run build` - should succeed
4. Run `npm run dev` - should start server
5. Access http://localhost:3000 - should load

**Acceptance Criteria**:
- [ ] All linting passes
- [ ] Type checking passes
- [ ] Build succeeds
- [ ] Dev server runs
- [ ] No console errors

## Completion Checklist

- [ ] All 15 tasks completed
- [ ] Project builds successfully
- [ ] Development environment functional
- [ ] Git repository properly configured
- [ ] Documentation created
- [ ] Ready for Phase 1 development

## Estimated Duration

3-4 days for initial setup and configuration

## Notes

- This chunk must be completed before any other development
- Ensure all team members can run the project locally
- Document any platform-specific issues (Mac/Windows/Linux)
- Keep dependencies up to date from the start
