import { AppError } from "../errors/AppError";
import { assignTaskToAdmin, findAdminById, findAllTasks, findTaskById, updateTaskStatus } from "../repositories/admin.task.repository";
import { AdminTaskListQuery } from "../types/Admin";
import { Paginated } from "../types/pagination";
import { Task } from "../types/task";
import { parsePagination } from "../utils/pagination";

const TASK_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const
type TaskStatus = (typeof TASK_STATUSES)[number]

export const getAdminTasks = async(query:AdminTaskListQuery):  Promise<Paginated<Task>> =>{

    const search = query.search?.trim() || undefined
    const status = query.status?.trim()|| undefined

    if(status && !(TASK_STATUSES as readonly string[]).includes(status)){
        throw new AppError(400, "Status must be open , resolved or in progress ")
    }

    const { page, limit } = parsePagination(query)

    const { tasks, total } = await findAllTasks({
        search , status, page, limit
    })

    return {
        items: tasks,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
    }
}

export async function updateAdminTaskStatus(
  taskId: string,
  status: unknown,
): Promise<Task> {
  if (
    typeof status !== "string" ||
    !TASK_STATUSES.includes(status as TaskStatus)
  ) {
    throw new AppError(
      400,
      "status must be between open, inprogress or resolved",
    );
  }

  const task = await updateTaskStatus(taskId, status);

  if (!task) {
    throw new AppError(404, "Task not found");
  }

  return task;
}

export async function reassignTask(
  taskId: string,
  adminId: unknown,
): Promise<Task> {
  if (typeof adminId !== "string" || !adminId) {
    throw new AppError(400, "adminId is required");
  }

  const admin = await findAdminById(adminId);

  if (!admin || admin.role !== "ADMIN") {
    throw new AppError(400, "adminId must belong to an existing ADMIN user");
  }

  const existingTask = await findTaskById(taskId);

  if (!existingTask) {
    throw new AppError(404, "Task not found");
  }

  if (existingTask.user_id === adminId) {
    throw new AppError(400, "A task cannot be assigned to its own creator");
  }

  const task = await assignTaskToAdmin(taskId, adminId);

  if (!task) {
    throw new AppError(404, "Task not found");
  }

  return task;
}