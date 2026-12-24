import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware";
import { uploadTaskAttachments } from "../middlewares/upload.middleware";
import { userApiRateLimiter } from "../middlewares/rateLimit.middleware";
import { addAttachmentsToTask, createUserTask, delteUserTask, getTasksByUser, getUserTaskById, updateTaskByUser } from "../services/user.task.services";

export const userTaskRoute = Router()

userTaskRoute.use(authenticate)
userTaskRoute.use(userApiRateLimiter)

userTaskRoute.post("/", uploadTaskAttachments, async (req,res,next)=>{
    try {
        const task = await createUserTask(req.user!.userId, req.body.title, req.files as Express.Multer.File[])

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
        const tasks = await getTasksByUser(req.user!.userId, req.query)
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

userTaskRoute.post("/:taskId/attachments", uploadTaskAttachments, async(req,res,next)=>{
    try {
        const attachments = await addAttachmentsToTask(req.user!.userId, req.params.taskId as string, req.files as Express.Multer.File[])

        res.status(201).json({
            success:true,
            data:{
                attachments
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