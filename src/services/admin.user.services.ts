import { AppError } from "../errors/AppError";
import { countUnresolvedTasksForUser } from "../repositories/admin.task.repository";
import { findAllUsers, findUserById, updateUserRole } from "../repositories/auth.repository";
import { AdminUserListQuery } from "../types/Admin";
import { Paginated } from "../types/pagination";
import { User } from "../types/User";
import { parsePagination } from "../utils/pagination";

const USER_ROLES = ["USER", "ADMIN", "MASTER_ADMIN"] as const

export const getAdminUsers = async (query: AdminUserListQuery): Promise<Paginated<User>> => {
  const search = query.search?.trim() || undefined
  const role = query.role?.trim() || undefined

  if (role && !(USER_ROLES as readonly string[]).includes(role)) {
    throw new AppError(400, "role must be USER, ADMIN or MASTER_ADMIN")
  }

  const { page, limit } = parsePagination(query)

  const { users, total } = await findAllUsers({ search, role, page, limit })

  return {
    items: users,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  }
}

export const promoteUserToAdmin = async (userId: string): Promise<User> => {
  const user = await findUserById(userId);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  if (user.role !== "USER") {
    throw new AppError(400, `User is already ${user.role}`);
  }

  const unresolvedCount = await countUnresolvedTasksForUser(userId);

  if (unresolvedCount > 0) {
    throw new AppError(
      409,
      `User has ${unresolvedCount} unresolved task(s). Resolve them before promoting to admin.`,
    );
  }

  const updatedUser = await updateUserRole(userId, "ADMIN");

  if (!updatedUser) {
    throw new AppError(404, "User not found");
  }

  return updatedUser;
};
