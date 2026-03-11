import { Router, type IRouter } from "express";
import healthRouter from "./health";
import alertsRouter from "./alerts";
import detectionsRouter from "./detections";
import respondersRouter from "./responders";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(alertsRouter);
router.use(detectionsRouter);
router.use(respondersRouter);
router.use(dashboardRouter);

export default router;
