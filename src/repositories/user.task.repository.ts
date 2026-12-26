import { PoolClient } from "pg";
import { pool } from "../lib/db";
import { Task, TaskAttachment } from "../types/task";


export const findLeastLoadedAdminId = async(client: PoolClient, excludeUserId: string): Promise<string | null> => {
    const result = await client.query<{ id: string }>(
        `
        SELECT u.id
        FROM users u
        LEFT JOIN support_tasks t
            ON t.assigned_admin_id = u.id AND t.status != 'RESOLVED'
        WHERE u.role = 'ADMIN' AND u.id != $1
        GROUP BY u.id
        ORDER BY COUNT(t.id) ASC, u.id ASC
        LIMIT 1
        `,
        [excludeUserId]
    )
    return result.rows[0]?.id ?? null
}

export const createTask = async(client: PoolClient, userId:string, title:string, assignedAdminId: string | null): Promise<Task> =>{

    const result =  await client.query<Task>(
        `
        INSERT INTO support_tasks (title,user_id,assigned_admin_id)
        VALUES($1,$2,$3)
        RETURNING id, user_id, title, status, created_at, updated_at, assigned_admin_id
        `,
        [title,userId,assignedAdminId]
    )
    return result.rows[0]
}

export const insertTaskAttachment = async(
    client: PoolClient,
    params: { taskId: string, fileUrl: string, publicId: string, mimeType: string, fileSize: number }
): Promise<TaskAttachment> => {
    const result = await client.query<TaskAttachment>(
        `
        INSERT INTO task_attachments (task_id, file_url, cloudinary_public_id, mime_type, file_size)
        VALUES ($1,$2,$3,$4,$5)
        RETURNING id, task_id, file_url, cloudinary_public_id, mime_type, file_size, created_at
        `,
        [params.taskId, params.fileUrl, params.publicId, params.mimeType, params.fileSize]
    )
    return result.rows[0]
}

export const fetchAttachmentsByTaskId = async(taskId: string): Promise<TaskAttachment[]> => {
    const result = await pool.query<TaskAttachment>(
        `
        SELECT id, task_id, file_url, cloudinary_public_id, mime_type, file_size, created_at
        FROM task_attachments
        WHERE task_id = $1
        ORDER BY created_at ASC
        `,
        [taskId]
    )
    return result.rows
}

export const fetchAttachmentsByTaskIds = async(taskIds: string[]): Promise<TaskAttachment[]> => {
    if (taskIds.length === 0) {
        return []
    }

    const result = await pool.query<TaskAttachment>(
        `
        SELECT id, task_id, file_url, cloudinary_public_id, mime_type, file_size, created_at
        FROM task_attachments
        WHERE task_id = ANY($1)
        ORDER BY created_at ASC
        `,
        [taskIds]
    )
    return result.rows
}

export const fetchTasksByUserId =async (userId:string, page:number, limit:number): Promise<{ tasks: Task[], total: number }> =>{
    const offset = (page - 1) * limit

    const [tasksResult, countResult] = await Promise.all([
        pool.query<Task>(
            `
            SELECT t.id, t.user_id, t.title, t.status, t.created_at, t.updated_at,
                   t.assigned_admin_id, a.email AS assignee_email
            FROM support_tasks t
            LEFT JOIN users a ON a.id = t.assigned_admin_id
            WHERE t.user_id =$1
            ORDER BY t.created_at DESC
            LIMIT $2 OFFSET $3
            `,
            [userId, limit, offset]
        ),
        pool.query<{ count: string }>(
            `
            SELECT COUNT(*)
            FROM support_tasks
            WHERE user_id =$1
            `,
            [userId]
        )
    ])

    return { tasks: tasksResult.rows, total: Number(countResult.rows[0].count) }
}

export const fetchUserTaskByTaskIdAndUser =async(userId:string, taskId:string): Promise<Task | null> =>{
     const result = await pool.query<Task>(
        `
        SELECT t.id, t.user_id, t.title, t.status, t.created_at, t.updated_at,
               t.assigned_admin_id, a.email AS assignee_email
        FROM support_tasks t
        LEFT JOIN users a ON a.id = t.assigned_admin_id
        WHERE t.user_id =$1 AND t.id =$2
        ORDER BY t.created_at DESC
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
