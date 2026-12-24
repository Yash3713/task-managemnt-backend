import { NextFunction, Request, Response } from "express";
import { RateLimiterRedis, RateLimiterRes } from "rate-limiter-flexible";
import { redis } from "../lib/redis";
import { rateLimitConfig } from "../config/rateLimits";

const buildLimiter = (keyPrefix: string, points: number, duration: number) =>
    new RateLimiterRedis({ storeClient: redis, keyPrefix, points, duration });

const loginIpLimiter = buildLimiter("rl:login:ip", rateLimitConfig.login.points, rateLimitConfig.login.duration);
const loginEmailLimiter = buildLimiter("rl:login:email", rateLimitConfig.login.points, rateLimitConfig.login.duration);
const signupLimiter = buildLimiter("rl:signup:ip", rateLimitConfig.signup.points, rateLimitConfig.signup.duration);
const refreshLimiter = buildLimiter("rl:refresh:ip", rateLimitConfig.refresh.points, rateLimitConfig.refresh.duration);
const userApiLimiter = buildLimiter("rl:user-api", rateLimitConfig.userApi.points, rateLimitConfig.userApi.duration);
const adminApiLimiter = buildLimiter("rl:admin-api", rateLimitConfig.adminApi.points, rateLimitConfig.adminApi.duration);

const requestIp = (req: Request): string => req.ip ?? "unknown";

const rejectWithRetry = (res: Response, rejection: RateLimiterRes) => {
    const retryAfterSeconds = Math.ceil(rejection.msBeforeNext / 1000);
    res.set("Retry-After", String(retryAfterSeconds));
    res.status(429).json({
        success: false,
        message: "Too many requests, please try again later",
        retryAfterSeconds
    });
};

const limiterMiddleware = (limiter: RateLimiterRedis, keyFn: (req: Request) => string) =>
    async (req: Request, res: Response, next: NextFunction) => {
        try {
            await limiter.consume(keyFn(req));
            next();
        } catch (rejection) {
            if (rejection instanceof RateLimiterRes) {
                return rejectWithRetry(res, rejection);
            }
            next(rejection as Error);
        }
    };

export const loginRateLimiter = async(req: Request, res: Response, next: NextFunction) => {
    const ip = requestIp(req);
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "unknown";

    try {
        await Promise.all([
            loginIpLimiter.consume(ip),
            loginEmailLimiter.consume(email)
        ]);
        next();
    } catch (rejection) {
        if (rejection instanceof RateLimiterRes) {
            return rejectWithRetry(res, rejection);
        }
        next(rejection as Error);
    }
};

export const signupRateLimiter = limiterMiddleware(signupLimiter, requestIp);
export const googleLoginRateLimiter = limiterMiddleware(loginIpLimiter, requestIp);
export const refreshRateLimiter = limiterMiddleware(refreshLimiter, requestIp);
export const userApiRateLimiter = limiterMiddleware(userApiLimiter, req => `user:${req.user?.userId ?? requestIp(req)}`);
export const adminApiRateLimiter = limiterMiddleware(adminApiLimiter, req => `user:${req.user?.userId ?? requestIp(req)}`);
