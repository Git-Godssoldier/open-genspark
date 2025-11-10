"use client";

/**
 * Custom hook for using Convex agents in React components
 * Provides easy access to Super Agent actions
 */

import { useAction, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

export function useConvexAgent() {
  const chatAction = useAction(api.actions.chat);
  const createThreadAction = useAction(api.actions.createThread);
  const generateSlidesAction = useAction(api.actions.generateSlides);
  const connectGoogleSheetAction = useAction(api.actions.connectGoogleSheet);
  const connectGoogleDocAction = useAction(api.actions.connectGoogleDoc);
  const getConnectedAccountsAction = useAction(api.actions.getConnectedAccounts);
  const streamChatAction = useAction(api.actions.streamChat);

  return {
    /**
     * Send a chat message to the agent
     */
    chat: async (params: {
      userId: string;
      prompt: string;
      threadId?: Id<"agent:threads">;
      sheetUrl?: string;
      docUrl?: string;
    }) => {
      return await chatAction(params);
    },

    /**
     * Create a new conversation thread
     */
    createThread: async (userId: string) => {
      return await createThreadAction({ userId });
    },

    /**
     * Generate presentation slides
     */
    generateSlides: async (params: {
      content: string;
      slideCount?: number;
      style?: string;
    }) => {
      return await generateSlidesAction(params);
    },

    /**
     * Connect to Google Sheets
     */
    connectGoogleSheet: async (userId: string) => {
      return await connectGoogleSheetAction({ userId });
    },

    /**
     * Connect to Google Docs
     */
    connectGoogleDoc: async (userId: string) => {
      return await connectGoogleDocAction({ userId });
    },

    /**
     * Get connected accounts
     */
    getConnectedAccounts: async (userId: string) => {
      return await getConnectedAccountsAction({ userId });
    },

    /**
     * Stream chat responses (for real-time updates)
     */
    streamChat: async (params: {
      userId: string;
      prompt: string;
      threadId?: Id<"agent:threads">;
    }) => {
      return await streamChatAction(params);
    },
  };
}
