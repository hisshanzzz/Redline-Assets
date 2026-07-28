import { pgTable, serial, text, jsonb, timestamp } from "drizzle-orm/pg-core";

export const regulationUpdatesTable = pgTable("regulation_updates", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  status: text("status").notNull().default("pending"),
  relevanceReasoning: text("relevance_reasoning"),
  requirement: jsonb("requirement"),
  affectedPolicies: jsonb("affected_policies").notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  processedAt: timestamp("processed_at"),
});

export type RegulationUpdate = typeof regulationUpdatesTable.$inferSelect;
