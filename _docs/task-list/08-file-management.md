# Task Chunk 08: File Management

## Overview
Implement file tree browser, Monaco code editor integration, and file CRUD operations.

## Dependencies
- Chunk 04: Workspace Foundation
- Chunk 05: AI Integration (file tools)

## Key Tasks

1. Create FileTree component
2. Integrate Monaco Editor
3. Implement file open/close functionality
4. Add YAML syntax highlighting
5. Create file save operation
6. Implement file revert functionality
7. Add file diff viewer
8. Create file search functionality
9. Implement file creation via AI
10. Add file deletion with confirmation
11. Update file tool implementations in lib/llm/tools.ts
12. Create file state management atoms
13. Add large file handling
14. Implement editor keyboard shortcuts
15. Test file operations end-to-end

## Critical Files
- `components/FileTree.tsx`
- `components/CodeEditor.tsx`
- `components/DiffViewer.tsx`
- `lib/workspace/files.ts` - File operations
- `lib/llm/tools.ts` - File tool implementations
- `atoms/editor.ts` - Editor state

## Acceptance Criteria
- [ ] File tree displays workspace files
- [ ] Monaco editor loads and edits files
- [ ] YAML syntax highlighting works
- [ ] File save persists changes
- [ ] Diff viewer shows changes
- [ ] Tool calling can read/write files
- [ ] Large files handled gracefully

## Estimated Duration
3-4 days
