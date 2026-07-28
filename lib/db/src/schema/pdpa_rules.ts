import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const pdpaRulesTable = pgTable("pdpa_rules", {
  id: serial("id").primaryKey(),
  ruleId: text("rule_id").notNull().unique(),
  title: text("title").notNull(),
  clauseText: text("clause_text").notNull(),
  category: text("category").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertPdpaRuleSchema = createInsertSchema(pdpaRulesTable).omit({ id: true, createdAt: true });
export type InsertPdpaRule = z.infer<typeof insertPdpaRuleSchema>;
export type PdpaRule = typeof pdpaRulesTable.$inferSelect;
