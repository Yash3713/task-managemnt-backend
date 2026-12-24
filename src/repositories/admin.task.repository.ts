import { pool } from "../lib/db";
import { AdminTaskListQuery } from "../types/Admin";
import { Task } from "../types/task";


export async function findAllTasks(
  filters: AdminTaskListQuery & { page: number; limit: number },
): Promise<{ tasks: Task[]; total: number }> {
  const conditions: string[] = [];
  const values: unknown[] = [];

  let paramIndex = 1;

  if (filters.search) {
    conditions.push(`title ILIKE $${paramIndex}`);
    values.push(`%${filters.search}%`);
    paramIndex++;
  }

  if (filters.status) {
    conditions.push(`status = $${paramIndex}`);
    values.push(filters.status);
    paramIndex++;
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const offset = (filters.page - 1) * filters.limit;

  const [tasksResult, countResult] = await Promise.all([
    pool.query<Task>(
      `
        SELECT id, title, status, user_id, created_at, updated_at
        FROM support_tasks
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
        `,
      [...values, filters.limit, offset],
    ),
    pool.query<{ count: string }>(
      `
        SELECT COUNT(*)
        FROM support_tasks
        ${whereClause}
        `,
      values,
    ),
  ]);

  return { tasks: tasksResult.rows, total: Number(countResult.rows[0].count) };
}

export async function countUnresolvedTasksForUser(userId: string): Promise<number> {
  const result = await pool.query<{ count: string }>(
    `
        SELECT COUNT(*)
        FROM support_tasks
        WHERE user_id = $1 AND status != 'RESOLVED'
        `,
    [userId],
  );

  return Number(result.rows[0].count);
}

export async function updateTaskStatus(
  taskId: string,
  status: string,
): Promise<Task | null> {
  const result = await pool.query<Task>(
    `
        UPDATE support_tasks
        SET status = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING id, title, status, user_id, created_at, updated_at
        `,
    [status, taskId],
  );

  return result.rows[0] ?? null;
}