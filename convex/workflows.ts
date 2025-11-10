/**
 * Workflow orchestration for Super Agent
 * Durable, reliable multi-step operations
 */

import { WorkflowManager } from "@convex-dev/workflow";
import { components } from "./_generated/api";
import { internal, api } from "./_generated/api";
import { v } from "convex/values";
import { internalAction, internalMutation } from "./_generated/server";

// Initialize workflow manager
const workflows = new WorkflowManager(components.workflow);

/**
 * Chat Workflow
 * Handles user chat interactions with proper error handling and retries
 */
export const chatWorkflow = workflows.define({
  args: {
    threadId: v.id("agent:threads"),
    userId: v.string(),
    prompt: v.string(),
    agentName: v.optional(v.string()),
  },
  handler: async (step, { threadId, userId, prompt, agentName }) => {
    // Step 1: Save user message
    const messageId = await step.runMutation(internal.workflows.saveUserMessage, {
      threadId,
      userId,
      prompt,
    });

    // Step 2: Get Composio tools for the user
    const composioTools = await step.runAction(internal.workflows.getComposioToolsAction, {
      userId,
    });

    // Step 3: Generate agent response
    const response = await step.runAction(internal.workflows.generateAgentResponse, {
      threadId,
      userId,
      prompt,
      agentName: agentName || "SuperAgent",
    });

    // Step 4: Save agent response
    await step.runMutation(internal.workflows.saveAgentMessage, {
      threadId,
      agentName: agentName || "SuperAgent",
      response: response.text,
    });

    return response;
  },
  onComplete: async (ctx, args, result) => {
    // Log completion or handle errors
    if (result.error) {
      console.error("Chat workflow failed:", result.error);
    }
  },
});

/**
 * Slide Generation Workflow
 * Handles presentation generation from content
 */
export const slideGenerationWorkflow = workflows.define({
  args: {
    threadId: v.id("agent:threads"),
    userId: v.string(),
    content: v.string(),
    slideCount: v.number(),
    style: v.string(),
  },
  handler: async (step, { threadId, userId, content, slideCount, style }) => {
    // Step 1: Generate slides using AI
    const slides = await step.runAction(internal.workflows.generateSlidesAction, {
      content,
      slideCount,
      style,
    });

    // Step 2: Save slides to thread context
    await step.runMutation(internal.workflows.saveSlidesToThread, {
      threadId,
      slides: slides.slides,
    });

    return slides;
  },
});

/**
 * Document Connection Workflow
 * Handles connecting Google Sheets or Docs
 */
export const documentConnectionWorkflow = workflows.define({
  args: {
    threadId: v.id("agent:threads"),
    userId: v.string(),
    documentUrl: v.string(),
    documentType: v.union(v.literal("sheet"), v.literal("doc")),
  },
  handler: async (step, { threadId, userId, documentUrl, documentType }) => {
    // Step 1: Verify user has connected account
    const hasConnection = await step.runAction(internal.workflows.verifyComposioConnection, {
      userId,
      toolkit: documentType === "sheet" ? "GOOGLESHEETS" : "GOOGLEDOCS",
    });

    if (!hasConnection) {
      throw new Error(`Please connect your Google ${documentType === "sheet" ? "Sheets" : "Docs"} account first`);
    }

    // Step 2: Extract document ID and validate
    const documentId = await step.runAction(internal.workflows.extractDocumentId, {
      documentUrl,
      documentType,
    });

    // Step 3: Save connection to thread
    await step.runMutation(internal.workflows.saveDocumentConnection, {
      threadId,
      documentId,
      documentUrl,
      documentType,
    });

    return {
      documentId,
      documentType,
      message: `📊 ${documentType === "sheet" ? "Spreadsheet" : "Document"} Connected!`
    };
  },
});

// Internal actions and mutations for workflow steps

export const saveUserMessage = internalMutation({
  args: {
    threadId: v.id("agent:threads"),
    userId: v.string(),
    prompt: v.string(),
  },
  handler: async (ctx, { threadId, userId, prompt }) => {
    // Use agent component's saveMessage function
    const { saveMessage } = await import("@convex-dev/agent");
    return await saveMessage(ctx, components.agent, {
      threadId,
      prompt,
    });
  },
});

export const saveAgentMessage = internalMutation({
  args: {
    threadId: v.id("agent:threads"),
    agentName: v.string(),
    response: v.string(),
  },
  handler: async (ctx, { threadId, agentName, response }) => {
    const { saveMessage } = await import("@convex-dev/agent");
    return await saveMessage(ctx, components.agent, {
      threadId,
      agentName,
      message: {
        role: "assistant",
        content: response,
      },
    });
  },
});

export const getComposioToolsAction = internalAction({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, { userId }) => {
    const { getComposioTools } = await import("./composioTools");
    return await getComposioTools(userId);
  },
});

export const generateAgentResponse = internalAction({
  args: {
    threadId: v.id("agent:threads"),
    userId: v.string(),
    prompt: v.string(),
    agentName: v.string(),
  },
  handler: async (ctx, { threadId, userId, prompt, agentName }) => {
    const { superAgent } = await import("./agents");

    // Get agent response
    const result = await superAgent.asTextAction()({
      threadId,
      prompt,
    }, ctx);

    return result;
  },
});

export const generateSlidesAction = internalAction({
  args: {
    content: v.string(),
    slideCount: v.number(),
    style: v.string(),
  },
  handler: async (ctx, { content, slideCount, style }) => {
    const { slideGenerationTool } = await import("./tools");

    return await slideGenerationTool.execute({
      content,
      slideCount,
      style: style as 'professional' | 'creative' | 'minimal' | 'academic',
    });
  },
});

export const saveSlidesToThread = internalMutation({
  args: {
    threadId: v.id("agent:threads"),
    slides: v.any(),
  },
  handler: async (ctx, { threadId, slides }) => {
    // Store slides in a custom table or thread metadata
    // For now, we'll save it as a system message
    const { saveMessage } = await import("@convex-dev/agent");
    return await saveMessage(ctx, components.agent, {
      threadId,
      message: {
        role: "system",
        content: `[SLIDES_GENERATED: ${slides.length} slides]`,
      },
    });
  },
});

export const verifyComposioConnection = internalAction({
  args: {
    userId: v.string(),
    toolkit: v.string(),
  },
  handler: async (ctx, { userId, toolkit }) => {
    const { getComposioClient } = await import("./composioTools");
    const composio = getComposioClient();

    try {
      const connectedAccounts = await composio.connectedAccounts.list();
      return connectedAccounts.some(account =>
        account.appName?.toLowerCase().includes(toolkit.toLowerCase())
      );
    } catch (error) {
      console.error("Error verifying Composio connection:", error);
      return false;
    }
  },
});

export const extractDocumentId = internalAction({
  args: {
    documentUrl: v.string(),
    documentType: v.union(v.literal("sheet"), v.literal("doc")),
  },
  handler: async (ctx, { documentUrl, documentType }) => {
    const pattern = documentType === "sheet"
      ? /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/
      : /\/document\/d\/([a-zA-Z0-9-_]+)/;

    const match = documentUrl.match(pattern);
    if (!match) {
      throw new Error(`Invalid Google ${documentType === "sheet" ? "Sheets" : "Docs"} URL`);
    }

    return match[1];
  },
});

export const saveDocumentConnection = internalMutation({
  args: {
    threadId: v.id("agent:threads"),
    documentId: v.string(),
    documentUrl: v.string(),
    documentType: v.string(),
  },
  handler: async (ctx, { threadId, documentId, documentUrl, documentType }) => {
    // Save document connection metadata
    const { saveMessage } = await import("@convex-dev/agent");
    return await saveMessage(ctx, components.agent, {
      threadId,
      message: {
        role: "system",
        content: `[DOCUMENT_CONNECTED: ${documentType}:${documentId}]`,
      },
    });
  },
});
