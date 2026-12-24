import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { requireAdmin, requireMasterAdmin } from "../middlewares/admin.middleware";
import { adminApiRateLimiter } from "../middlewares/rateLimit.middleware";
import { getAdminTasks, reassignTask, updateAdminTaskStatus } from "../services/admin.task.services";

export const adminTaskRouter = Router()

adminTaskRouter.use(authenticate,requireAdmin)
adminTaskRouter.use(adminApiRateLimiter)

adminTaskRouter.get("/", async (req, res, next) => {
  try {
    const data = await getAdminTasks(req.query);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
});

adminTaskRouter.patch("/:taskId/status", async (req, res, next) => {
  try {
    const task = await updateAdminTaskStatus(
      req.params.taskId,
      req.body.status,
    );

    res.status(200).json({
      success: true,
      data: { task },
    });
  } catch (error) {
    next(error);
  }
});

adminTaskRouter.patch("/:taskId/assign", requireMasterAdmin, async (req, res, next) => {
  try {
    const task = await reassignTask(req.params.taskId as string, req.body.adminId);

    res.status(200).json({
      success: true,
      data: { task },
    });
  } catch (error) {
    next(error);
  }
});