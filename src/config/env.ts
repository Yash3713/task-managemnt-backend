import dotenv from 'dotenv'

dotenv.config()


export const checkRequiredEnvVariables = (key: string): string => {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
};


export const env = {
    port: Number(process.env.PORT ?? 8081),
    isProduction: (process.env.NODE_ENV ?? "development") === "production",
    nodeEnv: process.env.NODE_ENV ?? "development",
    logLevel: process.env.LOG_LEVEL ?? 'info',
    corsOrigins: (process.env.CORS_ORIGINS ?? "http://localhost:3000")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    databaseUrl: checkRequiredEnvVariables('DATABASE_URL'),
    jwtSecret: checkRequiredEnvVariables("JWT_SECRET"),
    jwtSecretExpiresIn: checkRequiredEnvVariables("JWT_SECRET_TOKEN_EXPIRES_IN"),
    googleClientId: checkRequiredEnvVariables("GOOGLE_CLIENT_ID"),
    redisUrl: process.env.REDIS_URL ?? "redis://localhost:6379",
    refreshTokenExpiresInDays: Number(process.env.REFRESH_TOKEN_EXPIRES_IN_DAYS ?? 30),
    cloudinaryCloudName: checkRequiredEnvVariables("CLOUDINARY_CLOUD_NAME"),
    cloudinaryApiKey: checkRequiredEnvVariables("CLOUDINARY_API_KEY"),
    cloudinaryApiSecret: checkRequiredEnvVariables("CLOUDINARY_API_SECRET")
} as const