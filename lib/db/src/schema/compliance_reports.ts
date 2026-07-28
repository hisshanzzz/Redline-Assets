import { pgTable, serial, integer, text, jsonb, timestamp } from "drizzle-orm/pg-core";

export const complianceReportsTable = pgTable("compliance_reports", {
  id: serial("id").primaryKey(),
  policyId: integer("policy_id").notNull(),
  policyName: text("policy_name").notNull(),
  overallStatus: text("overall_status").notNull(),
  policySummary: text("policy_summary").notNull(),
  findings: jsonb("findings").notNull().default([]),
  reportSummary: text("report_summary"),
  recommendedActions: jsonb("recommended_actions").notNull().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ComplianceReport = typeof complianceReportsTable.$inferSelect;
