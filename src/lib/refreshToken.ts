import crypto from "node:crypto";
import { redis } from "./redis";
import { env } from "../config/env";

const REFRESH_TOKEN_PREFIX = "refresh:"; // token -> familyId
const FAMILY_PREFIX = "refresh_family:"; // familyId -> JSON { userId, currentToken }
const USER_FAMILIES_PREFIX = "user_families:"; // userId -> set of familyIds
const REFRESH_TOKEN_TTL_SECONDS = env.refreshTokenExpiresInDays * 24 * 60 * 60;

type FamilyData = {
    userId: string;
    currentToken: string;
};

export type RotateResult = {
    userId: string;
    refreshToken: string;
};

const generateToken = (): string => crypto.randomBytes(32).toString("hex");

const generateFamilyId = (): string => crypto.randomBytes(16).toString("hex");

const getFamily = async (familyId: string): Promise<FamilyData | null> => {
    const raw = await redis.get(`${FAMILY_PREFIX}${familyId}`);
    return raw ? (JSON.parse(raw) as FamilyData) : null;
};

const setFamily = async (familyId: string, data: FamilyData): Promise<void> => {
    await redis.set(`${FAMILY_PREFIX}${familyId}`, JSON.stringify(data), "EX", REFRESH_TOKEN_TTL_SECONDS);
};

const revokeFamily = async (familyId: string, userId: string): Promise<void> => {
    const family = await getFamily(familyId);
    if (family) {
        await redis.del(`${REFRESH_TOKEN_PREFIX}${family.currentToken}`);
    }
    await redis.del(`${FAMILY_PREFIX}${familyId}`);
    await redis.srem(`${USER_FAMILIES_PREFIX}${userId}`, familyId);
};

// Creates a brand-new session (used on login).
export const createRefreshToken = async (userId: string): Promise<string> => {
    const token = generateToken();
    const familyId = generateFamilyId();

    await redis.set(`${REFRESH_TOKEN_PREFIX}${token}`, familyId, "EX", REFRESH_TOKEN_TTL_SECONDS);
    await setFamily(familyId, { userId, currentToken: token });
    await redis.sadd(`${USER_FAMILIES_PREFIX}${userId}`, familyId);
    await redis.expire(`${USER_FAMILIES_PREFIX}${userId}`, REFRESH_TOKEN_TTL_SECONDS);

    return token;
};

export const getUserIdByRefreshToken = async (token: string): Promise<string | null> => {
    const familyId = await redis.get(`${REFRESH_TOKEN_PREFIX}${token}`);
    if (!familyId) return null;

    const family = await getFamily(familyId);
    return family?.userId ?? null;
};

export const deleteRefreshToken = async (token: string): Promise<void> => {
    const familyId = await redis.get(`${REFRESH_TOKEN_PREFIX}${token}`);
    if (!familyId) return;

    const family = await getFamily(familyId);
    await redis.del(`${REFRESH_TOKEN_PREFIX}${token}`);
    await redis.del(`${FAMILY_PREFIX}${familyId}`);
    if (family) {
        await redis.srem(`${USER_FAMILIES_PREFIX}${family.userId}`, familyId);
    }
};

// Rotates a refresh token within its session (family). If the presented token
// was already rotated away (i.e. it's a replay of a stolen/used token), this
// is treated as token theft: the whole family is revoked so the thief and the
// legitimate user are both signed out, and REUSE_DETECTED is thrown.
export const rotateRefreshToken = async (token: string): Promise<RotateResult | "REUSE_DETECTED" | null> => {
    const familyId = await redis.get(`${REFRESH_TOKEN_PREFIX}${token}`);
    if (!familyId) return null;

    const family = await getFamily(familyId);
    if (!family) return null;

    if (family.currentToken !== token) {
        await revokeFamily(familyId, family.userId);
        return "REUSE_DETECTED";
    }

    const newToken = generateToken();
    await redis.del(`${REFRESH_TOKEN_PREFIX}${token}`);
    await redis.set(`${REFRESH_TOKEN_PREFIX}${newToken}`, familyId, "EX", REFRESH_TOKEN_TTL_SECONDS);
    await setFamily(familyId, { userId: family.userId, currentToken: newToken });

    return { userId: family.userId, refreshToken: newToken };
};

// Revokes every session (refresh token family) belonging to a user.
export const revokeAllRefreshTokensForUser = async (userId: string): Promise<void> => {
    const familyIds = await redis.smembers(`${USER_FAMILIES_PREFIX}${userId}`);
    for (const familyId of familyIds) {
        await revokeFamily(familyId, userId);
    }
    await redis.del(`${USER_FAMILIES_PREFIX}${userId}`);
};
