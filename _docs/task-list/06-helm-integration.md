# Task Chunk 06: Helm Integration

## Overview
Integrate Helm CLI via nodejs-helm wrapper and implement tool calling for Helm operations.

## Dependencies
- Chunk 01: Project Setup
- Chunk 05: AI Integration (tool framework)

## Key Tasks

1. Install nodejs-helm and @kubernetes/client-node
2. Create Helm operation wrappers (lib/helm/operations.ts)
3. Implement helmTemplate function
4. Implement helmLint function
5. Implement helmDependency operations
6. Create chart validation logic
7. Implement Helm output parsing
8. Add error handling for Helm commands
9. Update tool definitions with actual implementations
10. Create Helm command sanitization
11. Add Helm binary health check
12. Test Helm operations with sample charts
13. Create Dockerfile with Helm binary
14. Document Helm binary requirements

## Critical Files
- `lib/helm/operations.ts` - Helm CLI wrappers
- `lib/helm/validation.ts` - Chart validation
- `lib/helm/parser.ts` - Output parsing
- `lib/llm/tools.ts` - Update tool implementations
- `Dockerfile` - Include Helm binary

## Acceptance Criteria
- [ ] helm template executes successfully
- [ ] helm lint validates charts
- [ ] Tool calling integration works
- [ ] Helm errors handled gracefully
- [ ] Output parsing correct
- [ ] Docker image includes Helm

## Estimated Duration
3-4 days
