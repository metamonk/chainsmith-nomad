# Task Chunk 03: Authentication

## Overview
Implement user authentication using NextAuth.js with OAuth providers (Google, GitHub).

## Dependencies
- Chunk 01: Project Setup
- Chunk 02: Database Infrastructure

## Key Tasks

1. Install and configure NextAuth.js beta (App Router support)
2. Create auth configuration with OAuth providers
3. Implement login/signup pages
4. Create authentication middleware
5. Add session management
6. Create user profile pages
7. Implement logout functionality
8. Add protected route HOC
9. Create auth utilities and hooks
10. Test authentication flow end-to-end

## Critical Files
- `app/api/auth/[...nextauth]/route.ts` - NextAuth configuration
- `app/auth/login/page.tsx` - Login page
- `app/auth/signup/page.tsx` - Signup page
- `lib/auth/session.ts` - Session utilities
- `middleware.ts` - Auth middleware

## Acceptance Criteria
- [ ] Users can sign up with OAuth
- [ ] Users can log in with OAuth
- [ ] Sessions persist correctly
- [ ] Protected routes redirect to login
- [ ] User profile accessible
- [ ] Logout works correctly

## Estimated Duration
2-3 days
