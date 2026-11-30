import { AppError } from "../errors/AppError";
import { findAllTasks } from "../repositories/admin.task.repository";
import { AdminTaskListQuery, AdminTaskListResponse } from "../types/Admin";

const TASK_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const

export const getAdminTasks = async(query:AdminTaskListQuery):  Promise<AdminTaskListResponse> =>{

    const search = query.search?.trim() || undefined
    const status = query.status?.trim()|| undefined 

    if(status && !(TASK_STATUSES as readonly string[]).includes(status)){
        throw new AppError(400, "Status must be open , resolved or in progress ")
    }

    const tasks = await findAllTasks({
        search , status 
    })

    return {
        tasks
    }
}