# Cursor Coding Rules for Next.js AI App

## Project Architecture Overview

- **Framework**: Next.js 14+ with App Router
- **Database**: Neon PostgreSQL
- **AI SDK**: Vercel AI SDK
- **Deployment**: Vercel
- **State Management**: React hooks (useActionState, useOptimistic)

## Core Principles

### 1. Server Actions First

- Always prefer Server Actions over API routes for database operations
- Use `"use server"` directive at the top of server action files
- Place server actions in dedicated files: `src/lib/actions/` or `src/app/actions/`
- Return structured responses with success/error states

```typescript
// Example server action structure
export async function createMessage(prevState: any, formData: FormData) {
  try {
    const result = await db.insert(messages).values({...});
    revalidatePath('/chat');
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
```

### 2. Modern React Hooks Pattern

- Use `useActionState` for form submissions and server actions
- Implement `useOptimistic` for immediate UI updates
- Always handle loading, success, and error states

```typescript
// Component pattern
const [state, formAction, isPending] = useActionState(
  serverAction,
  initialState,
);
const [optimisticData, addOptimistic] = useOptimistic(data, updateFn);
```

### 3. Database Operations (Neon)

- Use Drizzle ORM or Prisma for type-safe database operations
- Always use connection pooling for production
- Implement proper error handling for database connections
- Use transactions for related operations

```typescript
// Database connection pattern
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);
```

## AI Integration Rules

### 4. Vercel AI SDK Implementation

- Use `streamText` for real-time AI responses
- Implement proper streaming with `StreamableValue`
- Handle AI responses with proper error boundaries
- Use `generateObject` for structured data when needed

```typescript
// AI streaming pattern
import { streamText } from "ai";
import { openai } from "@ai-sdk/openai";

export async function generateAIResponse(messages: Message[]) {
  const result = await streamText({
    model: openai("gpt-4-turbo"),
    messages,
    onFinish: async (result) => {
      // Save to database
    },
  });
  return result.toAIStreamResponse();
}
```

### 5. Data Fetching Strategy

- Create a centralized data service layer in `src/lib/data/`
- Use React Server Components for initial data loading
- Implement optimistic updates for user interactions
- Cache frequently accessed data appropriately

```typescript
// Data fetching service
export async function getMessages(userId: string) {
  const messages = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.userId, userId))
    .orderBy(desc(messagesTable.createdAt));

  return messages;
}
```

## Component Architecture

### 6. Component Structure

- Create reusable UI components in `src/components/ui/`
- Use Server Components by default, Client Components when needed
- Implement proper loading states and error boundaries
- Follow atomic design principles

### 7. Form Handling

- Use Server Actions with `useActionState` for all forms
- Implement client-side validation with server-side validation
- Provide immediate feedback with `useOptimistic`
- Handle form reset after successful submission

```typescript
// Form component pattern
export default function MessageForm({ onOptimisticAdd }: Props) {
  const [state, formAction, isPending] = useActionState(createMessage, null);
  const [optimisticMessages, addOptimistic] = useOptimistic(messages, addMessage);

  const handleSubmit = (formData: FormData) => {
    addOptimistic({ content: formData.get('content'), id: crypto.randomUUID() });
    formAction(formData);
  };

  return (
    <form action={handleSubmit}>
      {/* form fields */}
    </form>
  );
}
```

## File Organization

### 8. Directory Structure

```
src/
├── app/
│   ├── (dashboard)/
│   ├── api/ (minimal usage)
│   └── globals.css
├── components/
│   ├── ui/
│   └── forms/
├── lib/
│   ├── actions/
│   ├── data/
│   ├── ai/
│   ├── db/
│   └── utils/
└── types/
```

## Performance & Best Practices

### 9. Optimization Rules

- Use `revalidatePath` after data mutations
- Implement proper caching strategies
- Use `Suspense` boundaries for loading states
- Optimize bundle size with dynamic imports when needed

### 10. Error Handling

- Implement global error boundaries
- Provide meaningful error messages to users
- Log errors properly for debugging
- Handle network failures gracefully

### 11. TypeScript Standards

- Use strict TypeScript configuration
- Define proper types for all data structures
- Use branded types for IDs when appropriate
- Export types from a centralized location

## AI-Specific Guidelines

### 12. Message Management

- Store conversation history efficiently
- Implement message streaming with proper UI updates
- Handle long conversations with pagination
- Provide message editing and deletion capabilities

### 13. AI Response Handling

- Stream responses for better UX
- Handle partial responses gracefully
- Implement retry logic for failed requests
- Cache AI responses when appropriate

## Development Workflow

### 14. Code Generation Instructions for Cursor

- Always generate complete, working code examples
- Include proper TypeScript types
- Add error handling by default
- Follow the established patterns consistently
- Generate tests when creating new functions
- Include proper JSDoc comments for complex functions

### 15. Common Patterns to Follow

- Server Action + useActionState + useOptimistic for data mutations
- Server Components for data fetching
- Proper loading and error states
- Consistent naming conventions
- Modular, reusable components

## Environment Variables Required

```env
DATABASE_URL=
OPENAI_API_KEY=
NEXT_PUBLIC_APP_URL=
```

## Testing Strategy

- Write unit tests for server actions
- Test AI integration with mock responses
- Implement E2E tests for critical user flows
- Use React Testing Library for component tests

Remember: Always prioritize user experience with optimistic updates, proper loading states, and graceful error handling.
