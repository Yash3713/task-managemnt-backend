import { Request,Response,NextFunction } from "express";
import { AppError } from "../errors/AppError";


export const requireAdmin= (req:Request, res:Response, next: NextFunction): void =>{

  if(req.user?.role !== "ADMIN"){
    next(new AppError(401,"Admin Access Required"))
    return 
  }


    next()

}