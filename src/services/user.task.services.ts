import { Task, TaskAttachment } from "../types/task";
import { Paginated, PaginationQuery } from "../types/pagination";
import { parsePagination } from "../utils/pagination";
import { AppError } from "../errors/AppError";
import {
    createTask,
    delteUserTaskByUserAndTaskId,
    fetchAttachmentsByTaskId,
    fetchAttachmentsByTaskIds,
    fetchTasksByUserId,
    fetchUserTaskByTaskIdAndUser,
    findLeastLoadedAdminId,
    insertTaskAttachment,
    updateTaskByUserAndTaskId
} from "../repositories/user.task.repository";
import { pool } from "../lib/db";
import { deleteFromCloudinary, uploadTaskAttachment } from "../lib/cloudinary";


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

const resourceTypeFor = (mimeType: string): "image" | "raw" => mimeType === "application/pdf" ? "raw" : "image"

const MAX_ATTACHMENTS_PER_TASK = 5

export const createUserTask = async(userId:string, title:unknown, files: Express.Multer.File[] = []): Promise<Task> =>{

    const validTitle = validateTitle(title)

    if (files.length > MAX_ATTACHMENTS_PER_TASK) {
        throw new AppError(400, `A task can have at most ${MAX_ATTACHMENTS_PER_TASK} attachments`)
    }

    const client = await pool.connect()
    const uploaded: { publicId: string, mimeType: string }[] = []

    try {
        await client.query("BEGIN")

        const assignedAdminId = await findLeastLoadedAdminId(client, userId)
        const task = await createTask(client, userId, validTitle, assignedAdminId)

        const attachments: TaskAttachment[] = []
        for (const file of files) {
            const { secureUrl, publicId } = await uploadTaskAttachment(file.buffer, file.mimetype)
            uploaded.push({ publicId, mimeType: file.mimetype })

            const attachment = await insertTaskAttachment(client, {
                taskId: task.id,
                fileUrl: secureUrl,
                publicId,
                mimeType: file.mimetype,
                fileSize: file.size
            })
            attachments.push(attachment)
        }

        await client.query("COMMIT")

        return { ...task, attachments }
    } catch (error) {
        await client.query("ROLLBACK")

        await Promise.allSettled(
            uploaded.map(({ publicId, mimeType }) => deleteFromCloudinary(publicId, resourceTypeFor(mimeType)))
        )

        if (error instanceof AppError) {
            throw error
        }
        throw new AppError(500, "Failed to create task")
    } finally {
        client.release()
    }
}

export const addAttachmentsToTask = async(userId:string, taskId:string, files: Express.Multer.File[]): Promise<TaskAttachment[]> => {

    if (!files || files.length === 0) {
        throw new AppError(400, "At least one file is required")
    }

    const existingTask = await fetchUserTaskByTaskIdAndUser(userId, taskId)
    if (!existingTask) {
        throw new AppError(404, "Task Does not Exist ")
    }

    const currentAttachments = await fetchAttachmentsByTaskId(taskId)
    if (currentAttachments.length + files.length > MAX_ATTACHMENTS_PER_TASK) {
        throw new AppError(400, `A task can have at most ${MAX_ATTACHMENTS_PER_TASK} attachments (currently has ${currentAttachments.length})`)
    }

    const client = await pool.connect()
    const uploaded: { publicId: string, mimeType: string }[] = []

    try {
        await client.query("BEGIN")

        const attachments: TaskAttachment[] = []
        for (const file of files) {
            const { secureUrl, publicId } = await uploadTaskAttachment(file.buffer, file.mimetype)
            uploaded.push({ publicId, mimeType: file.mimetype })

            const attachment = await insertTaskAttachment(client, {
                taskId,
                fileUrl: secureUrl,
                publicId,
                mimeType: file.mimetype,
                fileSize: file.size
            })
            attachments.push(attachment)
        }

        await client.query("COMMIT")

        return attachments
    } catch (error) {
        await client.query("ROLLBACK")

        await Promise.allSettled(
            uploaded.map(({ publicId, mimeType }) => deleteFromCloudinary(publicId, resourceTypeFor(mimeType)))
        )

        if (error instanceof AppError) {
            throw error
        }
        throw new AppError(500, "Failed to upload attachments")
    } finally {
        client.release()
    }
}

export const getTasksByUser = async(userId:string, query: PaginationQuery) :Promise<Paginated<Task>> =>{
    const { page, limit } = parsePagination(query)

    const { tasks, total } = await fetchTasksByUserId(userId, page, limit)

    let items = tasks
    if (tasks.length > 0) {
        const attachments = await fetchAttachmentsByTaskIds(tasks.map(task => task.id))
        const attachmentsByTaskId = new Map<string, TaskAttachment[]>()
        for (const attachment of attachments) {
            const list = attachmentsByTaskId.get(attachment.task_id) ?? []
            list.push(attachment)
            attachmentsByTaskId.set(attachment.task_id, list)
        }

        items = tasks.map(task => ({ ...task, attachments: attachmentsByTaskId.get(task.id) ?? [] }))
    }

    return { items, page, limit, total, totalPages: Math.ceil(total / limit) }
}

export const getUserTaskById = async(userId:string, taskId:string): Promise<Task |null> =>{
    const task = await fetchUserTaskByTaskIdAndUser(userId,taskId)
    if (!task) {
        return null
    }

    const attachments = await fetchAttachmentsByTaskId(taskId)
    return { ...task, attachments }
}


export const updateTaskByUser = (userId:string, taskId:string, title:string): Promise<Task>=>{

     const validTitle = validateTitle(title)
    return updateTaskByUserAndTaskId(userId,taskId,validTitle)
}

export const delteUserTask = async(userId:string, taskId:string): Promise<void>=>{

    const attachments = await fetchAttachmentsByTaskId(taskId)

    const deleted =  await delteUserTaskByUserAndTaskId(userId,taskId)

     if(!deleted){
        throw new AppError(404, "Task Does not Exist ")
    }

    await Promise.allSettled(
        attachments.map(attachment => deleteFromCloudinary(attachment.cloudinary_public_id, resourceTypeFor(attachment.mime_type)))
    )

}
