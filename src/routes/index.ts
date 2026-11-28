// Combine all the routes in the index.ts file 

import { Router } from "express";
import { healthRouter } from "./health.routes";
import { authRouter } from "./auth.routes";

export const apiRouter = Router()

apiRouter.use(healthRouter)
apiRouter.use("/auth",authRouter)