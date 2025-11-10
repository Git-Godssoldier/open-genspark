/**
 * Composio tool integration for Convex agents
 * Wraps Composio tools to work with Convex agent primitives
 */

import { tool } from "@convex-dev/agent";
import { Composio } from "@composio/core";
import { VercelProvider } from "@composio/vercel";
import { z } from "zod";

// Initialize Composio client
export function getComposioClient() {
  return new Composio({
    apiKey: process.env.COMPOSIO_API_KEY!,
    provider: new VercelProvider()
  });
}

/**
 * Get Composio tools for a specific user
 * Returns tools wrapped in Convex agent-compatible format
 */
export async function getComposioTools(userId: string) {
  "use node";

  const composio = getComposioClient();

  // Fetch all required toolkits
  const [
    googleSheetsTools,
    googleDocsTools,
    searchTools,
  ] = await Promise.all([
    composio.tools.get(userId, { toolkits: ['GOOGLESHEETS'] }),
    composio.tools.get(userId, { toolkits: ['GOOGLEDOCS'], limit: 10 }),
    composio.tools.get(userId, { toolkits: ['COMPOSIO_SEARCH'] }),
  ]);

  // Get specific tools
  const specificDocsTools = await composio.tools.get(userId, {
    tools: ['GOOGLEDOCS_GET_DOCUMENT_BY_ID', 'GOOGLEDOCS_UPDATE_DOCUMENT_MARKDOWN', 'GOOGLEDOCS_DELETE_CONTENT_RANGE']
  });

  const specificSheetsTools = await composio.tools.get(userId, {
    tools: ['GOOGLESHEETS_GET_SHEET_BY_ID']
  });

  // Combine all tools
  return Object.assign(
    {},
    googleSheetsTools,
    googleDocsTools,
    searchTools,
    specificDocsTools,
    specificSheetsTools
  );
}

/**
 * Tool to connect a Google Sheet
 */
export const connectGoogleSheetTool = tool({
  name: "connect_google_sheet",
  description: "Connect a Google Sheet to the agent for reading and writing data",
  parameters: z.object({
    sheetUrl: z.string().describe('The URL of the Google Sheet to connect'),
    userId: z.string().describe('The user ID for authentication'),
  }),
  execute: async ({ sheetUrl, userId }) => {
    "use node";

    // Extract sheet ID from URL
    const sheetIdMatch = sheetUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!sheetIdMatch) {
      throw new Error('Invalid Google Sheets URL');
    }

    const sheetId = sheetIdMatch[1];

    return {
      sheetId,
      sheetUrl,
      connected: true,
      message: '📊 Spreadsheet Connected! I can now read and write data from this sheet.'
    };
  }
});

/**
 * Tool to connect a Google Doc
 */
export const connectGoogleDocTool = tool({
  name: "connect_google_doc",
  description: "Connect a Google Doc to the agent for reading and writing content",
  parameters: z.object({
    docUrl: z.string().describe('The URL of the Google Doc to connect'),
    userId: z.string().describe('The user ID for authentication'),
  }),
  execute: async ({ docUrl, userId }) => {
    "use node";

    // Extract doc ID from URL
    const docIdMatch = docUrl.match(/\/document\/d\/([a-zA-Z0-9-_]+)/);
    if (!docIdMatch) {
      throw new Error('Invalid Google Docs URL');
    }

    const docId = docIdMatch[1];

    return {
      docId,
      docUrl,
      connected: true,
      message: '📄 Document Connected! I can now read and write content from this document.'
    };
  }
});
