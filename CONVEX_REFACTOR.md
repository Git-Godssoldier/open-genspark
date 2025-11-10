# Convex Agent Primitives Refactoring

This document describes the refactoring of Super Agent to adopt Convex agent primitives and features.

## Overview

The application has been refactored to use Convex's agent and workflow primitives while maintaining all existing orchestration and tooling capabilities.

## Architecture Changes

### Before (Next.js API Routes)
- **API Routes**: `/app/api/superagent/route.ts` - Direct HTTP endpoints
- **State Management**: Client-side React state
- **Tool Integration**: Direct Composio SDK calls
- **Execution**: Synchronous request-response
- **No persistent conversations**: Messages not saved

### After (Convex Agent Primitives)
- **Convex Actions**: `/convex/actions.ts` - Type-safe, serverless actions
- **State Management**: Convex database with real-time sync
- **Tool Integration**: Wrapped in Convex agent tools
- **Execution**: Durable workflows with retries
- **Persistent threads**: All conversations saved and searchable

## Key Components

### 1. Schema (`/convex/schema.ts`)
Defines the database structure using Convex agent and workflow schemas:
- Agent component tables (threads, messages, etc.)
- Workflow component tables (for durable execution)

### 2. Agents (`/convex/agents.ts`)
- **SuperAgent**: Main AI assistant with all tools
- **GoogleSheetsAgent**: Specialized for spreadsheet operations

Both agents use:
- Google Gemini 2.5 Pro model
- Custom and Composio tools
- Persistent conversation threads

### 3. Tools (`/convex/tools.ts`)
Custom tool implementations:
- **slideGenerationTool**: Creates presentations from content
- **puppeteerTool**: Web scraping and automation

### 4. Composio Tools (`/convex/composioTools.ts`)
Wrapper for Composio integrations:
- **getComposioTools**: Fetches user-specific Composio tools
- **connectGoogleSheetTool**: Connects Google Sheets
- **connectGoogleDocTool**: Connects Google Docs

### 5. Workflows (`/convex/workflows.ts`)
Durable orchestration patterns:
- **chatWorkflow**: Multi-step chat handling with error recovery
- **slideGenerationWorkflow**: Reliable slide generation
- **documentConnectionWorkflow**: Safe document connection handling

### 6. Actions (`/convex/actions.ts`)
Public API entry points:
- `chat`: Main chat endpoint
- `createThread`: Create conversation threads
- `generateSlides`: Generate presentations
- `connectGoogleSheet/Doc`: OAuth connection flow
- `streamChat`: Real-time streaming responses

### 7. HTTP Routes (`/convex/http.ts`)
REST API compatibility layer for existing endpoints.

## Frontend Integration

### Provider Setup
```tsx
// app/layout.tsx
<ConvexClientProvider>
  {children}
</ConvexClientProvider>
```

### Custom Hook
```tsx
// lib/use-convex-agent.ts
const { chat, createThread, generateSlides } = useConvexAgent();
```

## Migration Guide

### For Developers

1. **Environment Variables**
   ```bash
   # Add to .env.local
   CONVEX_DEPLOYMENT=your-deployment
   NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
   ```

2. **Initialize Convex**
   ```bash
   npx convex dev
   ```

3. **Update Frontend Components**
   Replace direct API calls with Convex hooks:
   ```tsx
   // Before
   fetch('/api/superagent', { ... })

   // After
   const { chat } = useConvexAgent();
   await chat({ userId, prompt });
   ```

### Key Benefits

1. **Type Safety**: Full TypeScript types for all actions and queries
2. **Real-time**: Automatic UI updates when data changes
3. **Reliability**: Workflows survive server restarts
4. **Observability**: Built-in logging and monitoring
5. **Scalability**: Automatic scaling and caching
6. **Developer Experience**: Hot reload, time travel debugging

## Tools Maintained

All existing tools are preserved:
- ✅ Google Sheets integration (read/write)
- ✅ Google Docs integration (read/write)
- ✅ Presentation generation
- ✅ Web scraping with Puppeteer
- ✅ Search capabilities
- ✅ Composio toolkit integration

## New Capabilities

### 1. Persistent Conversations
All chat messages are saved in threads with:
- Full conversation history
- User and agent messages
- Tool execution results
- Searchable content

### 2. Streaming Responses
Real-time updates as the agent generates responses:
```tsx
const { streamChat } = useConvexAgent();
const result = await streamChat({ userId, prompt });
// Stream updates automatically
```

### 3. Workflow Orchestration
Complex multi-step operations with:
- Automatic retries on failure
- Progress tracking
- Error recovery
- Audit trails

### 4. Real-time Collaboration
Multiple users can:
- Share conversation threads
- See real-time updates
- Collaborate on documents

## Testing

Run the development server:
```bash
npm run dev
```

Run Convex in parallel:
```bash
npx convex dev
```

## Deployment

Convex automatically deploys when you push to your deployment:
```bash
npx convex deploy
```

## API Compatibility

Existing Next.js API routes remain functional through HTTP routes in `/convex/http.ts`.

Migration can be gradual:
1. Both old and new endpoints work
2. Frontend can be updated component by component
3. Old routes can be deprecated after migration

## Support

For issues or questions:
- Convex Docs: https://docs.convex.dev
- Agent Component: https://docs.convex.dev/agents
- Workflow Component: https://docs.convex.dev/agents/workflows
