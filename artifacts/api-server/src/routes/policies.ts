import { Router, type IRouter } from "express";
import { db, policiesTable, pdpaRulesTable, complianceReportsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreatePolicyBody,
  GetPolicyParams,
  DeletePolicyParams,
  AnalyzePolicyParams,
  ListPoliciesResponse,
  CreatePolicyResponse,
  GetPolicyResponse,
  AnalyzePolicyResponse,
} from "@workspace/api-zod";
import { analyzePolicy, generateReport } from "../lib/compliance-agent";

const router: IRouter = Router();

function serializePolicy(p: typeof policiesTable.$inferSelect) {
  return { ...p, createdAt: p.createdAt.toISOString() };
}

function serializeReport(r: typeof complianceReportsTable.$inferSelect) {
  return {
    ...r,
    createdAt: r.createdAt.toISOString(),
    findings: r.findings as object[],
    recommendedActions: (r.recommendedActions as string[]) ?? [],
  };
}

router.get("/policies", async (_req, res): Promise<void> => {
  const policies = await db.select().from(policiesTable).orderBy(desc(policiesTable.createdAt));
  res.json(ListPoliciesResponse.parse(policies.map(serializePolicy)));
});

router.post("/policies", async (req, res): Promise<void> => {
  const parsed = CreatePolicyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [policy] = await db.insert(policiesTable).values(parsed.data).returning();
  res.status(201).json(CreatePolicyResponse.parse(serializePolicy(policy)));
});

router.get("/policies/:id", async (req, res): Promise<void> => {
  const params = GetPolicyParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [policy] = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.id, params.data.id));
  if (!policy) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }
  res.json(GetPolicyResponse.parse(serializePolicy(policy)));
});

router.delete("/policies/:id", async (req, res): Promise<void> => {
  const params = DeletePolicyParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(policiesTable)
    .where(eq(policiesTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }
  res.sendStatus(204);
});

router.post("/policies/:id/analyze", async (req, res): Promise<void> => {
  const params = AnalyzePolicyParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [policy] = await db
    .select()
    .from(policiesTable)
    .where(eq(policiesTable.id, params.data.id));
  if (!policy) {
    res.status(404).json({ error: "Policy not found" });
    return;
  }

  const rules = await db.select().from(pdpaRulesTable);

  const analysis = await analyzePolicy(policy.content, policy.name, rules);

  const reportData = await generateReport(
    [{ policyName: policy.name, findings: analysis.findings, overall_status: analysis.overall_status }],
    `Policy: ${policy.name}`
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

  res.json(AnalyzePolicyResponse.parse(serializeReport(report)));
});

export default router;
