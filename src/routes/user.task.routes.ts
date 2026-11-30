import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { createUserTask, delteUserTask, getTasksByUser, getUserTaskById, updateTaskByUser } from "../services/user.task.services";

export const userTaskRoute = Router()

userTaskRoute.use(authenticate)

userTaskRoute.post("/", async (req,res,next)=>{
    try {
        const task = await createUserTask(req.user!.userId, req.body.title)

        res.status(201).json({
            success:true,
            data:{
                task
            }
        })
    } catch (error) {
        next(error)
    }
})

userTaskRoute.get("/", async(req,res,next)=>{
    try {
        const tasks = await getTasksByUser(req.user!.userId)
        res.status(201).json({
            success:true,
            data:{
                tasks
            }
        })
        
    } catch (error) {
        next(error)
    }
})

userTaskRoute.get("/:taskId", async(req,res,next)=>{
    try {
        const tasks = await getUserTaskById(req.user!.userId, req.params.taskId)
        res.status(201).json({
            success:true,
            data:{
                tasks
            }
        })
        
    } catch (error) {
        next(error)
    }
})

userTaskRoute.patch("/:taskId", async(req,res,next)=>{
    try {
         const updateTask = await updateTaskByUser(req.user!.userId,req.params.taskId,req.body.title)
         res.status(200).json({
            success:true,
            data:{
                updateTask
            }
        })
    } catch (error) {
        next(error)
    }
   
})

userTaskRoute.delete("/:taskId", async(req,res,next)=>{

   try {
        await delteUserTask(req.user!.userId,req.params.taskId)
        res.status(200).json({
            success:true,
            message:"Task Deleted"
        })

   } catch (error) {
        next(error)
   }
})