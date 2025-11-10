/**
 * HTTP endpoints for Convex
 * Provides REST API compatibility for existing Next.js routes
 */

import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

/**
 * Health check endpoint
 */
http.route({
  path: "/health",
  method: "GET",
  handler: httpAction(async (ctx) => {
    return new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

/**
 * Chat endpoint - POST /api/chat
 */
http.route({
  path: "/api/chat",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.json();
    const { userId, prompt, threadId, sheetUrl, docUrl } = body;

    try {
      const result = await ctx.runAction(api.actions.chat, {
        userId,
        prompt,
        threadId,
        sheetUrl,
        docUrl,
      });

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      return new Response(
        JSON.stringify({
          error: error instanceof Error ? error.message : "Unknown error",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  }),
});

/**
 * Generate slides endpoint - POST /api/generate-slides
 */
http.route({
  path: "/api/generate-slides",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.json();
    const { content, slideCount, style } = body;

    try {
      const result = await ctx.runAction(api.actions.generateSlides, {
        content,
        slideCount,
        style,
      });

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      return new Response(
        JSON.stringify({
          error: error instanceof Error ? error.message : "Unknown error",
        }),
        {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  }),
});

export default http;
