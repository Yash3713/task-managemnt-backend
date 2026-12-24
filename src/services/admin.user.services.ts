import { AppError } from "../errors/AppError";
import { countUnresolvedTasksForUser } from "../repositories/admin.task.repository";
import { findUserById, updateUserRole } from "../repositories/auth.repository";
import { User } from "../types/User";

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
