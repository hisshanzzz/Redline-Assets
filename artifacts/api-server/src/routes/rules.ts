import { Router, type IRouter } from "express";
import { db, pdpaRulesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateRuleBody,
  DeleteRuleParams,
  ListRulesResponse,
  CreateRuleResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serializeRule(r: typeof pdpaRulesTable.$inferSelect) {
  return { ...r, createdAt: r.createdAt.toISOString() };
}

router.get("/rules", async (_req, res): Promise<void> => {
  const rules = await db.select().from(pdpaRulesTable).orderBy(pdpaRulesTable.createdAt);
  res.json(ListRulesResponse.parse(rules.map(serializeRule)));
});

router.post("/rules", async (req, res): Promise<void> => {
  const parsed = CreateRuleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [rule] = await db.insert(pdpaRulesTable).values(parsed.data).returning();
  res.status(201).json(CreateRuleResponse.parse(serializeRule(rule)));
});

router.delete("/rules/:id", async (req, res): Promise<void> => {
  const params = DeleteRuleParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(pdpaRulesTable)
    .where(eq(pdpaRulesTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Rule not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
