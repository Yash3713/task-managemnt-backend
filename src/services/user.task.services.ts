import { title } from "node:process";
import { Task } from "../types/task";
import { AppError } from "../errors/AppError";
import { createTask, delteUserTaskByUserAndTaskId, fetchTasksByUserId, fetchUserTaskByTaskIdAndUser, updateTaskByUserAndTaskId } from "../repositories/user.task.repository";


const validateTitle  =(title:unknown): string =>{

    if(!title || typeof title !== "string"){
        throw new AppError(400,"Titile is Required")
    }

    const trimmedeTitle = title.trim()

    if(trimmedeTitle.length>50){
         throw new AppError(400,"Max length of title can be 50 letters ")
    }

    return trimmedeTitle
}

export const createUserTask =(userId:string, title:unknown): Promise<Task> =>{

    const validTitle = validateTitle(title)
    return createTask(userId,validTitle)
}

export const getTasksByUser = (userId:string) :Promise<Task[] | null> =>{
    return fetchTasksByUserId(userId)
}

export const getUserTaskById = (userId:string, taskId:string): Promise<Task |null> =>{
    return fetchUserTaskByTaskIdAndUser(userId,taskId)
}


export const updateTaskByUser = (userId:string, taskId:string, title:string): Promise<Task>=>{
    
     const validTitle = validateTitle(title)
    return updateTaskByUserAndTaskId(userId,taskId,validTitle)
}

export const delteUserTask = async(userId:string, taskId:string): Promise<void>=>{
   
    const deleted =  await delteUserTaskByUserAndTaskId(userId,taskId)
    
     if(!deleted){
        throw new AppError(404, "Task Does not Exist ")
    }

}
