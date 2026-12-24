import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { requireMasterAdmin } from "../middlewares/admin.middleware";
import { adminApiRateLimiter } from "../middlewares/rateLimit.middleware";
import { getAdminUsers, promoteUserToAdmin } from "../services/admin.user.services";

export const adminUserRouter = Router();

adminUserRouter.use(authenticate, requireMasterAdmin);
adminUserRouter.use(adminApiRateLimiter);

adminUserRouter.get("/", async (req, res, next) => {
  try {
    const data = await getAdminUsers(req.query);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
});

adminUserRouter.patch("/:userId/promote", async (req, res, next) => {
  try {
    const user = await promoteUserToAdmin(req.params.userId);

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
});
