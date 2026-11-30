import { pool } from "../lib/db";
import { Task } from "../types/task";


export const createTask = async(userId:string, title:string): Promise<Task> =>{
    
    const result =  await pool.query<Task>(
        `
        INSERT INTO support_tasks (title,user_id)
        VALUES($1,$2)
        RETURNING id, user_id, title, created_at, updated_at
        `,
        [title,userId]
    ) 
    return result.rows[0]
}

export const fetchTasksByUserId =async (userId:string): Promise<Task[] | null> =>{
    const result = await pool.query<Task>(
        `
        SELECT id,user_id, title, status, created_at,updated_at
        FROM support_tasks 
        WHERE user_id =$1
        ORDER BY created_at DESC
        `,
        [userId]
    )
    return result.rows ?? null
}

export const fetchUserTaskByTaskIdAndUser =async(userId:string, taskId:string): Promise<Task | null> =>{
     const result = await pool.query<Task>(
        `
        SELECT id,user_id, title, status, created_at,updated_at
        FROM support_tasks 
        WHERE user_id =$1 AND id =$2
        ORDER BY created_at DESC
        `,
        [userId,taskId]
    )
    return result.rows[0] ?? null
}

export const updateTaskByUserAndTaskId = async(userId:string, taskId:string, title:string): Promise<Task> => {

    const result = await pool.query<Task>(
        `
        UPDATE support_tasks
        SET title = $1 , updated_at = NOW()
        WHERE id= $2 AND user_id= $3
        RETURNING id,title,status,user_id,created_at,updated_at
        `,
        [title,taskId,userId]
    )
    return result.rows[0]
}


export const delteUserTaskByUserAndTaskId = async(userId:string, taskId:string): Promise<boolean> => {

    const result = await pool.query(
        `
        DELETE FROM support_tasks
        WHERE id=$1 AND user_id = $2  
        `,
        [taskId,userId] 
    )
    return (result.rowCount ?? 0) >0 
}
