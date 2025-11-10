import { defineApp } from "convex/server";
import agent from "@convex-dev/agent/convex.config";
import workflow from "@convex-dev/workflow/convex.config";

const app = defineApp();

// Add agent component for AI agent primitives
app.use(agent, { name: "agent" });

// Add workflow component for durable orchestration
app.use(workflow, { name: "workflow" });

export default app;
