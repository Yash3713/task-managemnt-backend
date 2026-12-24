export const rateLimitConfig = {
    login: { points: 5, duration: 15 * 60 },
    signup: { points: 5, duration: 60 * 60 },
    refresh: { points: 20, duration: 15 * 60 },
    userApi: { points: 200, duration: 60 },
    adminApi: { points: 400, duration: 60 }
} as const
