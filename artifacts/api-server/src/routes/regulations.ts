import { Router, type IRouter } from "express";
import { db, regulationUpdatesTable, policiesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateRegulationBody,
  GetRegulationParams,
  ProcessRegulationParams,
  ListRegulationsResponse,
  CreateRegulationResponse,
  GetRegulationResponse,
  ProcessRegulationResponse,
} from "@workspace/api-zod";
import {
  filterRelevance,
  extractRequirement,
  matchPoliciesToRequirement,
  COMPANY_PROFILE,
} from "../lib/compliance-agent";

const router: IRouter = Router();

function serializeRegulation(r: typeof regulationUpdatesTable.$inferSelect) {
  return {
    ...r,
    createdAt: r.createdAt.toISOString(),
    requirement: r.requirement ?? null,
    affectedPolicies: (r.affectedPolicies as object[]) ?? [],
    processedAt: r.processedAt ? r.processedAt.toISOString() : null,
  };
}

router.get("/regulations", async (_req, res): Promise<void> => {
  const regulations = await db
    .select()
    .from(regulationUpdatesTable)
    .orderBy(desc(regulationUpdatesTable.createdAt));
  res.json(ListRegulationsResponse.parse(regulations.map(serializeRegulation)));
});

router.post("/regulations", async (req, res): Promise<void> => {
  const parsed = CreateRegulationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [reg] = await db
    .insert(regulationUpdatesTable)
    .values({ ...parsed.data, status: "pending" })
    .returning();
  res.status(201).json(CreateRegulationResponse.parse(serializeRegulation(reg)));
});

router.get("/regulations/:id", async (req, res): Promise<void> => {
  const params = GetRegulationParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [reg] = await db
    .select()
    .from(regulationUpdatesTable)
    .where(eq(regulationUpdatesTable.id, params.data.id));
  if (!reg) {
    res.status(404).json({ error: "Regulation not found" });
    return;
  }
  res.json(GetRegulationResponse.parse(serializeRegulation(reg)));
});

router.post("/regulations/:id/process", async (req, res): Promise<void> => {
  const params = ProcessRegulationParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [reg] = await db
    .select()
    .from(regulationUpdatesTable)
    .where(eq(regulationUpdatesTable.id, params.data.id));
  if (!reg) {
    res.status(404).json({ error: "Regulation not found" });
    return;
  }

  // Stage 1: filter relevance
  const relevanceResult = await filterRelevance(reg.content, COMPANY_PROFILE);

  if (!relevanceResult.relevant) {
    const [updated] = await db
      .update(regulationUpdatesTable)
      .set({
        status: "irrelevant",
        relevanceReasoning: relevanceResult.reasoning,
        processedAt: new Date(),
      })
      .where(eq(regulationUpdatesTable.id, reg.id))
      .returning();
    res.json(ProcessRegulationResponse.parse(serializeRegulation(updated)));
    return;
  }

  // Stage 2: extract requirement
  const requirement = await extractRequirement(reg.content);

  if (requirement.ambiguous) {
    const [updated] = await db
      .update(regulationUpdatesTable)
      .set({
        status: "escalated",
        relevanceReasoning: relevanceResult.reasoning,
        requirement: requirement,
        processedAt: new Date(),
      })
      .where(eq(regulationUpdatesTable.id, reg.id))
      .returning();
    res.json(ProcessRegulationResponse.parse(serializeRegulation(updated)));
    return;
  }

  // Stage 3: match policies
  const policies = await db.select().from(policiesTable);
  const affectedPolicies = await matchPoliciesToRequirement(requirement, policies);

  const [updated] = await db
    .update(regulationUpdatesTable)
    .set({
      status: "processed",
      relevanceReasoning: relevanceResult.reasoning,
      requirement: requirement,
      affectedPolicies: affectedPolicies,
      processedAt: new Date(),
    })
    .where(eq(regulationUpdatesTable.id, reg.id))
    .returning();

  res.json(ProcessRegulationResponse.parse(serializeRegulation(updated)));
});

export default router;
