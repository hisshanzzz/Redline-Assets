import { Router, type IRouter } from "express";
import healthRouter from "./health";
import rulesRouter from "./rules";
import policiesRouter from "./policies";
import reportsRouter from "./reports";
import regulationsRouter from "./regulations";
import auditRouter from "./audit";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(rulesRouter);
router.use(policiesRouter);
router.use(reportsRouter);
router.use(regulationsRouter);
router.use(auditRouter);
router.use(dashboardRouter);

export default router;
