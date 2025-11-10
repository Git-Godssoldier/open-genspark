/**
 * Convex actions - Entry points for the Super Agent
 * These replace the Next.js API routes
 */

import { action } from "./_generated/server";
import { v } from "convex/values";
import { superAgent, googleSheetsAgent } from "./agents";
import { components } from "./_generated/api";
import { getComposioTools } from "./composioTools";

/**
 * Main chat action - handles user messages
 */
export const chat = action({
  args: {
    userId: v.string(),
    prompt: v.string(),
    threadId: v.optional(v.id("agent:threads")),
    sheetUrl: v.optional(v.string()),
    docUrl: v.optional(v.string()),
  },
  handler: async (ctx, { userId, prompt, threadId, sheetUrl, docUrl }) => {
    if (!userId) {
      throw new Error("Authentication required. Please sign in.");
    }

    // Handle document connections
    if (sheetUrl && !threadId) {
      return {
        response: `📊 **Spreadsheet Connected!** I've successfully connected to your Google Sheet. What would you like to do with it? For example, you can ask me to:\n\n- "Summarize the key insights from this data"`,
        hasSlides: false,
        threadId: null,
      };
    }

    if (docUrl && !threadId) {
      return {
        response: `📄 **Document Connected!** I've successfully connected to your Google Doc. What would you like to do with it? For example, you can ask me to:\n\n- "Summarize this document"\n- "Extract the key action items"\n- "Check for grammatical errors"`,
        hasSlides: false,
        threadId: null,
      };
    }

    // Create or continue thread
    let currentThreadId = threadId;
    if (!currentThreadId) {
      const thread = await superAgent.createThread();
      currentThreadId = thread.threadId;
    }

    // Get Composio tools for this user
    const composioTools = await getComposioTools(userId);

    // Merge Composio tools with built-in tools
    const allTools = {
      ...superAgent.tools,
      ...composioTools,
    };

    // Create agent instance with all tools
    const agentWithTools = {
      ...superAgent,
      tools: allTools,
    };

    // Generate response
    const result = await agentWithTools.asTextAction()({
      threadId: currentThreadId,
      prompt,
    }, ctx);

    // Check if slides were generated
    const hasSlides = result.text.includes('[SLIDES]');
    let slides = null;

    if (hasSlides) {
      // Extract slides from tool results if available
      // This is a simplified version - you may need to adjust based on actual tool results
      const slideMatch = result.text.match(/\[SLIDES:(.+?)\]/);
      if (slideMatch) {
        try {
          slides = JSON.parse(slideMatch[1]);
        } catch (e) {
          console.error("Failed to parse slides:", e);
        }
      }
    }

    return {
      response: result.text,
      hasSlides,
      slides,
      threadId: currentThreadId,
    };
  },
});

/**
 * Create a new thread
 */
export const createThread = action({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    const thread = await superAgent.createThread();
    return {
      threadId: thread.threadId,
    };
  },
});

/**
 * Get thread history
 */
export const getThreadHistory = action({
  args: {
    threadId: v.id("agent:threads"),
  },
  handler: async (ctx, { threadId }) => {
    // Fetch messages from the thread
    const messages = await ctx.runQuery(components.agent.lib.messages.list, {
      threadId,
    });

    return messages;
  },
});

/**
 * Generate slides from content
 */
export const generateSlides = action({
  args: {
    content: v.string(),
    slideCount: v.optional(v.number()),
    style: v.optional(v.string()),
  },
  handler: async (ctx, { content, slideCount = 5, style = "professional" }) => {
    const { slideGenerationTool } = await import("./tools");

    const result = await slideGenerationTool.execute({
      content,
      slideCount,
      style: style as 'professional' | 'creative' | 'minimal' | 'academic',
    });

    return result;
  },
});

/**
 * Connect to Google Sheets
 */
export const connectGoogleSheet = action({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    const { getComposioClient } = await import("./composioTools");
    const composio = getComposioClient();

    try {
      const integration = await composio.connectedAccounts.initiate({
        integrationId: "googlesheets",
        redirectUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/connection/google-sheet`,
        entityId: userId,
      });

      return {
        redirectUrl: integration.redirectUrl,
      };
    } catch (error) {
      throw new Error(`Failed to initiate Google Sheets connection: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  },
});

/**
 * Connect to Google Docs
 */
export const connectGoogleDoc = action({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    const { getComposioClient } = await import("./composioTools");
    const composio = getComposioClient();

    try {
      const integration = await composio.connectedAccounts.initiate({
        integrationId: "googledocs",
        redirectUrl: `${process.env.NEXT_PUBLIC_APP_URL}/api/connection/google-docs`,
        entityId: userId,
      });

      return {
        redirectUrl: integration.redirectUrl,
      };
    } catch (error) {
      throw new Error(`Failed to initiate Google Docs connection: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  },
});

/**
 * Check connected accounts
 */
export const getConnectedAccounts = action({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    const { getComposioClient } = await import("./composioTools");
    const composio = getComposioClient();

    try {
      const accounts = await composio.connectedAccounts.list({
        entityId: userId,
      });

      return accounts.map(account => ({
        id: account.id,
        appName: account.appName,
        status: account.status,
      }));
    } catch (error) {
      console.error("Error fetching connected accounts:", error);
      return [];
    }
  },
});

/**
 * Stream agent response (for real-time updates)
 */
export const streamChat = action({
  args: {
    userId: v.string(),
    prompt: v.string(),
    threadId: v.optional(v.id("agent:threads")),
  },
  handler: async (ctx, { userId, prompt, threadId }) => {
    if (!userId) {
      throw new Error("Authentication required. Please sign in.");
    }

    // Create or continue thread
    let currentThreadId = threadId;
    if (!currentThreadId) {
      const thread = await superAgent.createThread();
      currentThreadId = thread.threadId;
    }

    // Get Composio tools for this user
    const composioTools = await getComposioTools(userId);

    // Merge Composio tools with built-in tools
    const allTools = {
      ...superAgent.tools,
      ...composioTools,
    };

    // Create agent instance with all tools
    const agentWithTools = {
      ...superAgent,
      tools: allTools,
    };

    // Stream response
    const stream = await agentWithTools.asStreamAction()({
      threadId: currentThreadId,
      prompt,
    }, ctx);

    return {
      stream,
      threadId: currentThreadId,
    };
  },
});
