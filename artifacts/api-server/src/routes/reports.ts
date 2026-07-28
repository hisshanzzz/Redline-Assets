import { Router, type IRouter } from "express";
import { db, complianceReportsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  GetReportParams,
  DeleteReportParams,
  ListReportsResponse,
  GetReportResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/reports", async (_req, res): Promise<void> => {
  const reports = await db
    .select()
    .from(complianceReportsTable)
    .orderBy(desc(complianceReportsTable.createdAt));
  res.json(
    ListReportsResponse.parse(
      reports.map((r) => ({
        ...r,
        findings: r.findings as object[],
        recommendedActions: (r.recommendedActions as string[]) ?? [],
      }))
    )
  );
});

router.get("/reports/:id", async (req, res): Promise<void> => {
  const params = GetReportParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [report] = await db
    .select()
    .from(complianceReportsTable)
    .where(eq(complianceReportsTable.id, params.data.id));
  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  res.json(
    GetReportResponse.parse({
      ...report,
      findings: report.findings as object[],
      recommendedActions: (report.recommendedActions as string[]) ?? [],
    })
  );
});

router.delete("/reports/:id", async (req, res): Promise<void> => {
  const params = DeleteReportParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db
    .delete(complianceReportsTable)
    .where(eq(complianceReportsTable.id, params.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
