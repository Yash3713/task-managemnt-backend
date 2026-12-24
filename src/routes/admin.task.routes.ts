import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { requireAdmin } from "../middlewares/admin.middleware";
import { adminApiRateLimiter } from "../middlewares/rateLimit.middleware";
import { getAdminTasks, updateAdminTaskStatus } from "../services/admin.task.services";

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