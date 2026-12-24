import { OAuth2Client } from "google-auth-library"
import { env } from "../config/env"
import { AppError } from "../errors/AppError"

const client = new OAuth2Client(env.googleClientId)

export type GoogleProfile = {
    googleId: string
    email: string
}

export const verifyGoogleIdToken = async (idToken: string): Promise<GoogleProfile> => {
    let ticket

    try {
        ticket = await client.verifyIdToken({
            idToken,
            audience: env.googleClientId,
        })
    } catch (error) {
        throw new AppError(401, "Invalid Google ID token")
    }

    const payload = ticket.getPayload()

    if (!payload?.sub || !payload.email) {
        throw new AppError(401, "Invalid Google ID token payload")
    }

    if (!payload.email_verified) {
        throw new AppError(401, "Google email is not verified")
    }

    return {
        googleId: payload.sub,
        email: payload.email.toLowerCase().trim(),
    }
}
