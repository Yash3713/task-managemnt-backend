import crypto from "node:crypto";
import { redis } from "./redis";
import { env } from "../config/env";

const REFRESH_TOKEN_PREFIX = "refresh:";
const REFRESH_TOKEN_TTL_SECONDS = env.refreshTokenExpiresInDays * 24 * 60 * 60;

export const createRefreshToken = async (userId: string): Promise<string> => {
    const token = crypto.randomBytes(32).toString("hex");

    await redis.set(`${REFRESH_TOKEN_PREFIX}${token}`, userId, "EX", REFRESH_TOKEN_TTL_SECONDS);

    return token;
};

export const getUserIdByRefreshToken = async (token: string): Promise<string | null> => {
    return redis.get(`${REFRESH_TOKEN_PREFIX}${token}`);
};

export const deleteRefreshToken = async (token: string): Promise<void> => {
    await redis.del(`${REFRESH_TOKEN_PREFIX}${token}`);
};
