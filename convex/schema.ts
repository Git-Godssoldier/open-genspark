import { defineSchema } from "convex/server";
import { Agent } from "@convex-dev/agent";
import { Workflow } from "@convex-dev/workflow";

const schema = defineSchema({
  // Agent component tables
  ...Agent.schema,

  // Workflow component tables
  ...Workflow.schema,
});

export default schema;
