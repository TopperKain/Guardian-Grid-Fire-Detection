import { Router, type IRouter } from "express";
import healthRouter from "./health";
import alertsRouter from "./alerts";
import detectionsRouter from "./detections";
import respondersRouter from "./responders";
import dashboardRouter from "./dashboard";
import camerasRouter from "./cameras";

const router: IRouter = Router();

router.use(healthRouter);
router.use(alertsRouter);
router.use(detectionsRouter);
router.use(respondersRouter);
router.use(dashboardRouter);
router.use(camerasRouter);

export default router;
