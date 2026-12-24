// Combine all the routes in the index.ts file 

import { Router } from "express";
import { healthRouter } from "./health.routes";
import { authRouter } from "./auth.routes";
import { userTaskRoute } from "./user.task.routes";
import { adminTaskRouter } from "./admin.task.routes";
import { adminUserRouter } from "./admin.user.routes";

export const apiRouter = Router()

apiRouter.use(healthRouter)
apiRouter.use("/auth",authRouter)
apiRouter.use("/task",userTaskRoute)
apiRouter.use("/admin/task",adminTaskRouter)
apiRouter.use("/admin/users",adminUserRouter)