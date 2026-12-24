import { Request,Response,NextFunction } from "express";
import { AppError } from "../errors/AppError";


export const requireAdmin= (req:Request, res:Response, next: NextFunction): void =>{

  if(req.user?.role !== "ADMIN" && req.user?.role !== "MASTER_ADMIN"){
    next(new AppError(403,"Admin Access Required"))
    return
  }


    next()

}

export const requireMasterAdmin = (req:Request, res:Response, next: NextFunction): void =>{

  if(req.user?.role !== "MASTER_ADMIN"){
    next(new AppError(403,"Master Admin Access Required"))
    return
  }

    next()

}