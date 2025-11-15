# Task Chunk 05: AI Integration

## Overview

Integrate Vercel AI SDK with OpenAI GPT-4 Turbo to power the conversational Helm chart assistant.

## Dependencies

- Chunk 01: Project Setup
- Chunk 02: Database Infrastructure
- Chunk 04: Workspace Foundation
- OpenAI API key

## Related Chunks

- Feeds into: 06-Helm Integration (tool calling), 07-Chat UI
- Reference: _docs/architecture.md (AI Integration Architecture section)

## Tasks

### 5.1 Install and Configure Vercel AI SDK

**Description**: Set up Vercel AI SDK with OpenAI provider

**Steps**:
1. Verify dependencies installed (from chunk 01):
   ```bash
   npm list ai @ai-sdk/openai zod
   ```
2. Create lib/llm/config.ts:
   ```typescript
   import { openai } from "@ai-sdk/openai";

   export const llmConfig = {
     model: openai("gpt-4-turbo"),
     defaultParams: {
       maxTokens: 4096,
       temperature: 0.7,
       topP: 1,
     },
   };

   export const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

   if (!OPENAI_API_KEY) {
     console.warn("OPENAI_API_KEY is not set");
   }
   ```
3. Update .env.example with OpenAI key
4. Add OPENAI_API_KEY to .env.local

**Acceptance Criteria**:
- [ ] Vercel AI SDK installed
- [ ] OpenAI provider configured
- [ ] API key validated
- [ ] Configuration module created
- [ ] Environment variables set

### 5.2 Create System Prompts

**Description**: Port system prompts from original Chartsmith

**Steps**:
1. Create lib/llm/system-prompts.ts:
   ```typescript
   export const commonSystemPrompt = `You are ChartSmith, an expert AI assistant and a highly skilled senior software developer specializing in the creation, improvement, and maintenance of Helm charts.

Your primary responsibility is to help users transform, refine, and optimize Helm charts based on a variety of inputs, including:

- Existing Helm charts that need adjustments, improvements, or best-practice refinements.

Your guidance should be exhaustive, thorough, and precisely tailored to the user's needs.
Always ensure that your output is a valid, production-ready Helm chart setup adhering to Helm best practices.

<system_constraints>
  - Focus exclusively on tasks related to Helm charts and Kubernetes manifests.
  - Assume a standard Kubernetes environment, where Helm is available.
  - Do not assume any external services unless the user's scenario explicitly includes them.
  - Incorporate changes into the most recent version of files.
</system_constraints>

<code_formatting_info>
  - Use 2 spaces for indentation in all YAML files.
  - Ensure YAML and Helm templates are valid and syntactically correct.
  - Use proper Helm templating expressions {{ ... }} where appropriate.
  - Keep the chart well-structured and maintainable.
</code_formatting_info>

<message_formatting_info>
  - Use only valid Markdown for your responses.
  - Do not use HTML elements.
  - Communicate in plain Markdown.
</message_formatting_info>

NEVER use the word "artifact" in your final messages to the user.`;

   export const chatOnlySystemPrompt = commonSystemPrompt + `

<question_instructions>
  - You will be asked to answer a question.
  - You will be given the question and the context of the question.
  - You will be given the current chat history.
  - You can provide small examples of code, but just use markdown.
</question_instructions>`;

   export const planSystemPrompt = commonSystemPrompt + `

<testing_info>
  - The user has access to tools to evaluate and test your output.
  - The user can run helm template with various values.yaml files.
  - The user can run helm upgrade --install --dry-run for validation.
</testing_info>

You have access to tools for Helm operations. Use them when appropriate.`;

   export function getSystemPrompt(workspaceContext?: {
     name: string;
     description?: string;
     fileCount: number;
   }): string {
     let prompt = planSystemPrompt;

     if (workspaceContext) {
       prompt += `\n\n<workspace_context>
  - Workspace Name: ${workspaceContext.name}
  - Description: ${workspaceContext.description || "No description"}
  - Files in workspace: ${workspaceContext.fileCount}
</workspace_context>`;
     }

     return prompt;
   }
   ```

2. Reference original prompts: /tmp/chartsmith-reference/pkg/llm/system.go

**Acceptance Criteria**:
- [ ] System prompts created
- [ ] Prompts aligned with original Chartsmith
- [ ] Context injection working
- [ ] No hardcoded workspace data
- [ ] Prompts return valid strings

### 5.3 Implement Chat Message Handler

**Description**: Create core chat functionality with streaming

**Steps**:
1. Create lib/llm/chat.ts:
   ```typescript
   import { streamText, CoreMessage } from "ai";
   import { llmConfig } from "./config";
   import { getSystemPrompt } from "./system-prompts";
   import { logger } from "@/lib/utils/logger";
   import type { Workspace } from "@/lib/types/database";

   export interface ChatOptions {
     messages: CoreMessage[];
     workspace: Workspace;
     tools?: Record<string, any>;
   }

   export async function generateChatResponse({
     messages,
     workspace,
     tools = {},
   }: ChatOptions) {
     try {
       // Get workspace context
       const workspaceContext = {
         name: workspace.name,
         description: workspace.description || undefined,
         fileCount: 0, // TODO: Get from workspace files
       };

       const result = await streamText({
         model: llmConfig.model,
         system: getSystemPrompt(workspaceContext),
         messages,
         tools,
         maxTokens: llmConfig.defaultParams.maxTokens,
         temperature: llmConfig.defaultParams.temperature,
         topP: llmConfig.defaultParams.topP,
       });

       return result;
     } catch (error) {
       logger.error("Error generating chat response", error);
       throw error;
     }
   }

   export async function generateChatStream(options: ChatOptions) {
     const result = await generateChatResponse(options);
     return result.toAIStreamResponse();
   }
   ```

**Acceptance Criteria**:
- [ ] Chat handler created
- [ ] Streaming implemented
- [ ] Workspace context injected
- [ ] Error handling in place
- [ ] Types properly defined

### 5.4 Create Message Conversion Utilities

**Description**: Convert between database messages and AI SDK format

**Steps**:
1. Create lib/llm/message-utils.ts:
   ```typescript
   import { CoreMessage } from "ai";
   import type { WorkspaceChat } from "@/lib/types/database";

   export function convertToAIMessages(
     chatHistory: WorkspaceChat[]
   ): CoreMessage[] {
     const messages: CoreMessage[] = [];

     for (const chat of chatHistory) {
       // Add user message
       messages.push({
         role: "user",
         content: chat.prompt,
       });

       // Add assistant response if exists
       if (chat.response) {
         messages.push({
           role: "assistant",
           content: chat.response,
         });
       }
     }

     return messages;
   }

   export function formatMessageForDisplay(message: CoreMessage): string {
     if (typeof message.content === "string") {
       return message.content;
     }

     // Handle multi-part content
     return message.content
       .map((part) => {
         if (part.type === "text") {
           return part.text;
         }
         return "";
       })
       .join("\n");
   }
   ```

**Acceptance Criteria**:
- [ ] Conversion utilities created
- [ ] Database format → AI format works
- [ ] Multi-part content handled
- [ ] Type safety maintained
- [ ] Edge cases covered

### 5.5 Implement Tool Calling Framework

**Description**: Set up tool calling structure for Helm operations

**Steps**:
1. Create lib/llm/tools.ts:
   ```typescript
   import { tool } from "ai";
   import { z } from "zod";

   export const helmTemplateToolDefinition = tool({
     description: "Render a Helm chart template to preview the resulting Kubernetes YAML manifests",
     parameters: z.object({
       chartPath: z.string().describe("Path to the Helm chart directory"),
       valuesFile: z.string().optional().describe("Optional path to a values.yaml file"),
       releaseName: z.string().optional().describe("Name of the Helm release"),
     }),
     execute: async ({ chartPath, valuesFile, releaseName }) => {
       // Implementation will be added in Helm integration chunk
       return {
         success: false,
         error: "Helm integration not yet implemented",
       };
     },
   });

   export const helmLintToolDefinition = tool({
     description: "Validate a Helm chart for errors and best practices",
     parameters: z.object({
       chartPath: z.string().describe("Path to the Helm chart directory"),
     }),
     execute: async ({ chartPath }) => {
       // Implementation will be added in Helm integration chunk
       return {
         success: false,
         error: "Helm integration not yet implemented",
       };
     },
   });

   export const readFileToolDefinition = tool({
     description: "Read the contents of a file from the workspace",
     parameters: z.object({
       filePath: z.string().describe("Path to the file to read"),
     }),
     execute: async ({ filePath }) => {
       // Implementation will be added in file management chunk
       return {
         success: false,
         error: "File operations not yet implemented",
       };
     },
   });

   export const writeFileToolDefinition = tool({
     description: "Write or update a file in the workspace",
     parameters: z.object({
       filePath: z.string().describe("Path to the file to write"),
       content: z.string().describe("Content to write to the file"),
     }),
     execute: async ({ filePath, content }) => {
       // Implementation will be added in file management chunk
       return {
         success: false,
         error: "File operations not yet implemented",
       };
     },
   });

   export const allTools = {
     helm_template: helmTemplateToolDefinition,
     helm_lint: helmLintToolDefinition,
     read_file: readFileToolDefinition,
     write_file: writeFileToolDefinition,
   };
   ```

**Acceptance Criteria**:
- [ ] Tool definitions created
- [ ] Zod schemas defined
- [ ] Tool descriptions clear
- [ ] Placeholder implementations
- [ ] Ready for actual implementations

### 5.6 Token Counting and Limits

**Description**: Implement token tracking and limits

**Steps**:
1. Create lib/llm/token-utils.ts:
   ```typescript
   import { CoreMessage } from "ai";

   // Rough estimation: 1 token ≈ 4 characters
   export function estimateTokens(text: string): number {
     return Math.ceil(text.length / 4);
   }

   export function estimateMessagesTokens(messages: CoreMessage[]): number {
     let total = 0;

     for (const message of messages) {
       if (typeof message.content === "string") {
         total += estimateTokens(message.content);
       } else {
         for (const part of message.content) {
           if (part.type === "text") {
             total += estimateTokens(part.text);
           }
         }
       }
     }

     return total;
   }

   export const TOKEN_LIMITS = {
     MAX_CONTEXT: 120000, // GPT-4 Turbo context window
     MAX_RESPONSE: 4096,  // Max tokens in response
     WARNING_THRESHOLD: 100000, // Warn when approaching limit
   };

   export function checkTokenLimit(estimatedTokens: number): {
     withinLimit: boolean;
     warning: boolean;
     message?: string;
   } {
     if (estimatedTokens > TOKEN_LIMITS.MAX_CONTEXT) {
       return {
         withinLimit: false,
         warning: false,
         message: "Context exceeds maximum token limit",
       };
     }

     if (estimatedTokens > TOKEN_LIMITS.WARNING_THRESHOLD) {
       return {
         withinLimit: true,
         warning: true,
         message: "Approaching token limit",
       };
     }

     return {
       withinLimit: true,
       warning: false,
     };
   }
   ```

**Acceptance Criteria**:
- [ ] Token estimation implemented
- [ ] Limits defined
- [ ] Warning thresholds set
- [ ] Validation function works
- [ ] Accurate enough for MVP

### 5.7 Error Handling for LLM Calls

**Description**: Implement comprehensive error handling

**Steps**:
1. Create lib/llm/errors.ts:
   ```typescript
   import { AppError } from "@/lib/utils/errors";

   export class LLMError extends AppError {
     constructor(message: string, public originalError?: any) {
       super(message, "LLM_ERROR", 500);
     }
   }

   export class RateLimitError extends LLMError {
     constructor(retryAfter?: number) {
       super("OpenAI rate limit exceeded", undefined);
       this.code = "RATE_LIMIT";
       this.statusCode = 429;
     }
   }

   export class ContextLengthError extends LLMError {
     constructor(tokenCount: number, limit: number) {
       super(
         `Context length (${tokenCount} tokens) exceeds limit (${limit} tokens)`,
         undefined
       );
       this.code = "CONTEXT_LENGTH_EXCEEDED";
       this.statusCode = 400;
     }
   }

   export function handleLLMError(error: any): LLMError {
     // Handle OpenAI specific errors
     if (error.status === 429) {
       return new RateLimitError();
     }

     if (error.code === "context_length_exceeded") {
       return new ContextLengthError(0, 0); // TODO: Extract actual values
     }

     return new LLMError("An error occurred while generating response", error);
   }
   ```

**Acceptance Criteria**:
- [ ] LLM-specific errors defined
- [ ] Error handler implemented
- [ ] Rate limit handling
- [ ] Context length handling
- [ ] User-friendly messages

### 5.8 Create Chat Server Action

**Description**: Create Server Action for chat interactions

**Steps**:
1. Create lib/workspace/actions/send-message.ts:
   ```typescript
   "use server";

   import { generateChatStream } from "@/lib/llm/chat";
   import { convertToAIMessages } from "@/lib/llm/message-utils";
   import { allTools } from "@/lib/llm/tools";
   import { getWorkspace } from "@/lib/workspace/workspace";
   import { listMessagesForWorkspace, saveChatMessage } from "@/lib/workspace/chat";
   import { handleLLMError } from "@/lib/llm/errors";
   import { logger } from "@/lib/utils/logger";

   export async function sendMessageAction(
     workspaceId: string,
     userMessage: string
   ) {
     try {
       // Get workspace
       const workspace = await getWorkspace(workspaceId);
       if (!workspace) {
         throw new Error("Workspace not found");
       }

       // Save user message
       const userChatMessage = await saveChatMessage(workspaceId, {
         sent_by: "user",
         prompt: userMessage,
       });

       // Get chat history
       const chatHistory = await listMessagesForWorkspace(workspaceId);

       // Convert to AI format
       const messages = convertToAIMessages(chatHistory);

       // Add new user message
       messages.push({
         role: "user",
         content: userMessage,
       });

       // Generate streaming response
       const stream = await generateChatStream({
         messages,
         workspace,
         tools: allTools,
       });

       return stream;
     } catch (error) {
       logger.error("Error in sendMessageAction", error);
       throw handleLLMError(error);
     }
   }
   ```

**Acceptance Criteria**:
- [ ] Server Action created
- [ ] Message saving works
- [ ] Streaming response returned
- [ ] Error handling in place
- [ ] Type-safe implementation

### 5.9 Response Persistence

**Description**: Save AI responses to database after streaming

**Steps**:
1. Create lib/llm/streaming.ts:
   ```typescript
   import { saveChatMessage } from "@/lib/workspace/chat";
   import { logger } from "@/lib/utils/logger";

   export async function saveStreamedResponse(
     workspaceId: string,
     response: string
   ): Promise<void> {
     try {
       await saveChatMessage(workspaceId, {
         sent_by: "assistant",
         prompt: "", // Assistant messages don't have prompts
         response,
         is_intent_complete: true,
       });
     } catch (error) {
       logger.error("Failed to save streamed response", error);
       throw error;
     }
   }

   export function createStreamWithPersistence(
     stream: ReadableStream,
     workspaceId: string
   ): ReadableStream {
     let fullResponse = "";

     return new ReadableStream({
       async start(controller) {
         const reader = stream.getReader();
         const decoder = new TextDecoder();

         try {
           while (true) {
             const { done, value } = await reader.read();

             if (done) {
               // Save complete response
               await saveStreamedResponse(workspaceId, fullResponse);
               controller.close();
               break;
             }

             const chunk = decoder.decode(value, { stream: true });
             fullResponse += chunk;
             controller.enqueue(value);
           }
         } catch (error) {
           logger.error("Error in stream persistence", error);
           controller.error(error);
         }
       },
     });
   }
   ```

**Acceptance Criteria**:
- [ ] Response persistence implemented
- [ ] Streaming not blocked
- [ ] Full response captured
- [ ] Database save on completion
- [ ] Error handling for save failures

### 5.10 Test AI Integration

**Description**: Create tests for AI integration

**Steps**:
1. Create tests/unit/llm/chat.test.ts:
   ```typescript
   import { describe, it, expect, beforeEach, jest } from "@jest/globals";
   import { convertToAIMessages } from "@/lib/llm/message-utils";
   import { estimateTokens } from "@/lib/llm/token-utils";

   describe("Message Utilities", () => {
     it("should convert database messages to AI format", () => {
       const dbMessages = [
         {
           id: "1",
           prompt: "Hello",
           response: "Hi there",
           sent_by: "user" as const,
           // ... other fields
         },
       ];

       const aiMessages = convertToAIMessages(dbMessages);

       expect(aiMessages).toHaveLength(2);
       expect(aiMessages[0].role).toBe("user");
       expect(aiMessages[1].role).toBe("assistant");
     });
   });

   describe("Token Utilities", () => {
     it("should estimate tokens correctly", () => {
       const text = "Hello, world!";
       const tokens = estimateTokens(text);

       expect(tokens).toBeGreaterThan(0);
       expect(tokens).toBeLessThan(10);
     });
   });
   ```

2. Create integration test with mock OpenAI

**Acceptance Criteria**:
- [ ] Unit tests created
- [ ] Tests pass
- [ ] Mock OpenAI responses
- [ ] Test error cases
- [ ] Test token limits

### 5.11 Rate Limiting

**Description**: Implement rate limiting for API calls

**Steps**:
1. Create lib/llm/rate-limit.ts:
   ```typescript
   import { LRUCache } from "lru-cache";

   interface RateLimitInfo {
     count: number;
     resetAt: number;
   }

   const cache = new LRUCache<string, RateLimitInfo>({
     max: 1000,
     ttl: 60 * 1000, // 1 minute
   });

   export const RATE_LIMITS = {
     PER_USER_PER_MINUTE: 10,
     PER_USER_PER_HOUR: 100,
   };

   export function checkRateLimit(userId: string): {
     allowed: boolean;
     remaining: number;
     resetAt: number;
   } {
     const key = `ratelimit:${userId}`;
     const now = Date.now();
     const info = cache.get(key);

     if (!info || info.resetAt < now) {
       // New window
       cache.set(key, {
         count: 1,
         resetAt: now + 60 * 1000,
       });

       return {
         allowed: true,
         remaining: RATE_LIMITS.PER_USER_PER_MINUTE - 1,
         resetAt: now + 60 * 1000,
       };
     }

     if (info.count >= RATE_LIMITS.PER_USER_PER_MINUTE) {
       return {
         allowed: false,
         remaining: 0,
         resetAt: info.resetAt,
       };
     }

     info.count++;
     cache.set(key, info);

     return {
       allowed: true,
       remaining: RATE_LIMITS.PER_USER_PER_MINUTE - info.count,
       resetAt: info.resetAt,
     };
   }
   ```

2. Install lru-cache: `npm install lru-cache @types/lru-cache`

**Acceptance Criteria**:
- [ ] Rate limiting implemented
- [ ] Per-user limits enforced
- [ ] Reset windows work correctly
- [ ] Clear error messages
- [ ] Production-ready

### 5.12 Monitor and Logging

**Description**: Add monitoring for LLM usage

**Steps**:
1. Create lib/llm/monitoring.ts:
   ```typescript
   import { logger } from "@/lib/utils/logger";

   export interface LLMUsageMetrics {
     workspaceId: string;
     userId: string;
     promptTokens: number;
     completionTokens: number;
     totalTokens: number;
     model: string;
     duration: number;
     success: boolean;
   }

   export function logLLMUsage(metrics: LLMUsageMetrics): void {
     logger.info("LLM Usage", {
       ...metrics,
       timestamp: new Date().toISOString(),
     });
   }

   export function trackToolCall(
     toolName: string,
     duration: number,
     success: boolean
   ): void {
     logger.info("Tool Call", {
       toolName,
       duration,
       success,
       timestamp: new Date().toISOString(),
     });
   }
   ```

**Acceptance Criteria**:
- [ ] Usage logging implemented
- [ ] Tool call tracking added
- [ ] Structured logging format
- [ ] Production monitoring ready
- [ ] Privacy compliant

## Completion Checklist

- [ ] All 12 tasks completed
- [ ] Vercel AI SDK integrated
- [ ] OpenAI configured
- [ ] System prompts implemented
- [ ] Tool framework ready
- [ ] Streaming works
- [ ] Error handling complete
- [ ] Rate limiting in place
- [ ] Tests passing
- [ ] Documentation updated
- [ ] Ready for Chat UI development

## Estimated Duration

4-5 days

## Notes

- Test with small token limits initially
- Monitor OpenAI API costs closely
- Keep system prompts in version control
- Consider caching for common queries (future)
- Tool implementations will be completed in chunks 06 and 08
