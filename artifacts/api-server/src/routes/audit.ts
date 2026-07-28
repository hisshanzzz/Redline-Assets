import { Router, type IRouter } from "express";
import { db, policiesTable, pdpaRulesTable, complianceReportsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { RunAuditResponse } from "@workspace/api-zod";
import { analyzePolicy, generateReport } from "../lib/compliance-agent";
import { batchProcess } from "@workspace/integrations-anthropic-ai/batch";

const router: IRouter = Router();

router.post("/audit/run", async (_req, res): Promise<void> => {
  const [policies, rules] = await Promise.all([
    db.select().from(policiesTable).orderBy(desc(policiesTable.createdAt)),
    db.select().from(pdpaRulesTable),
  ]);

  const reports = await batchProcess(
    policies,
    async (policy) => {
      const analysis = await analyzePolicy(policy.content, policy.name, rules);
      const reportData = await generateReport(
        [{ policyName: policy.name, findings: analysis.findings, overall_status: analysis.overall_status }],
        `Full Audit — ${policy.name}`
      );
      const [report] = await db
        .insert(complianceReportsTable)
        .values({
          policyId: policy.id,
          policyName: policy.name,
          overallStatus: analysis.overall_status,
          policySummary: analysis.policy_summary,
          findings: analysis.findings,
          reportSummary: reportData.summary,
          recommendedActions: reportData.recommended_actions,
        })
        .returning();
      return report;
    },
    { concurrency: 2, retries: 2 }
  );

  const result = {
    reports: reports.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      findings: r.findings as object[],
      recommendedActions: (r.recommendedActions as string[]) ?? [],
    })),
    totalPolicies: policies.length,
    completedAt: new Date().toISOString(),
  };

  res.json(RunAuditResponse.parse(result));
});

export default router;
