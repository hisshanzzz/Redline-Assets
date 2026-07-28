import { Router, type IRouter } from "express";
import { db, policiesTable, pdpaRulesTable, complianceReportsTable, regulationUpdatesTable } from "@workspace/db";
import { eq, desc, gte } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { GetDashboardStatsResponse, GetDashboardActivityResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  const [policies, rules, reports, regulations] = await Promise.all([
    db.select().from(policiesTable),
    db.select().from(pdpaRulesTable),
    db.select().from(complianceReportsTable),
    db.select().from(regulationUpdatesTable),
  ]);

  const breakdown = { compliant: 0, at_risk: 0, non_compliant: 0, needs_clarification: 0 };
  for (const r of reports) {
    const s = r.overallStatus as keyof typeof breakdown;
    if (s in breakdown) breakdown[s]++;
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentReports = reports.filter((r) => r.createdAt >= sevenDaysAgo);
  const pendingRegulations = regulations.filter((r) => r.status === "pending");

  res.json(
    GetDashboardStatsResponse.parse({
      totalPolicies: policies.length,
      totalRules: rules.length,
      totalReports: reports.length,
      complianceBreakdown: breakdown,
      recentReportsCount: recentReports.length,
      pendingRegulations: pendingRegulations.length,
    })
  );
});

router.get("/dashboard/activity", async (_req, res): Promise<void> => {
  const [reports, regulations, policies, rules] = await Promise.all([
    db.select().from(complianceReportsTable).orderBy(desc(complianceReportsTable.createdAt)).limit(5),
    db.select().from(regulationUpdatesTable).orderBy(desc(regulationUpdatesTable.createdAt)).limit(3),
    db.select().from(policiesTable).orderBy(desc(policiesTable.createdAt)).limit(3),
    db.select().from(pdpaRulesTable).orderBy(desc(pdpaRulesTable.createdAt)).limit(2),
  ]);

  type ActivityEvent = {
    id: string;
    type: "audit" | "regulation_update" | "policy_added" | "rule_added";
    title: string;
    description: string;
    status: string | null;
    timestamp: string;
  };

  const events: ActivityEvent[] = [
    ...reports.map((r) => ({
      id: `report-${r.id}`,
      type: "audit" as const,
      title: `Policy analysed: ${r.policyName}`,
      description: `Compliance analysis completed — ${r.overallStatus.replace(/_/g, " ")}`,
      status: r.overallStatus,
      timestamp: r.createdAt.toISOString(),
    })),
    ...regulations.map((r) => ({
      id: `reg-${r.id}`,
      type: "regulation_update" as const,
      title: `Regulation update: ${r.title}`,
      description: `Status: ${r.status}`,
      status: r.status,
      timestamp: r.createdAt.toISOString(),
    })),
    ...policies.map((p) => ({
      id: `policy-${p.id}`,
      type: "policy_added" as const,
      title: `Policy added: ${p.name}`,
      description: "New company policy document uploaded",
      status: null,
      timestamp: p.createdAt.toISOString(),
    })),
    ...rules.map((r) => ({
      id: `rule-${r.id}`,
      type: "rule_added" as const,
      title: `PDPA rule added: ${r.title}`,
      description: `Category: ${r.category}`,
      status: null,
      timestamp: r.createdAt.toISOString(),
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
   .slice(0, 10);

  res.json(GetDashboardActivityResponse.parse(events));
});

export default router;
