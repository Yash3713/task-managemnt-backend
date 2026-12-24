import { AppError } from "../errors/AppError"
import { createGoogleUser, createUser, findByUserEmail, findUserByEmailWithPassword, findUserByGoogleId, findUserById } from "../repositories/auth.repository"
import bcrypt from 'bcryptjs'
import { signAccessToken } from "../lib/jwt"
import { createRefreshToken, deleteRefreshToken, rotateRefreshToken } from "../lib/refreshToken"
import { logger } from "../lib/logger"
import { verifyGoogleIdToken } from "../lib/google"

export const registerUser = async(email:string,password:string):Promise<void> =>{
    if(!email || !password){
        throw new AppError(400, "Email and Password are required ")       
    }

    if(password.length<6){
        throw new AppError(400, "Password must be atleast 6 characters long ")
    }

    const normalizeEmail = email.toLowerCase().trim()
    const existingUser = await findByUserEmail(normalizeEmail)

    if(existingUser){
        throw new AppError(400, "User Already Exists")
    }

    const passwordHash = await bcrypt.hash(password,10)
    await createUser(normalizeEmail,passwordHash)
}


export const loginUser = async(email:string, password:string):Promise<{accessToken:string, refreshToken:string}> =>{
     if(!email || !password){
        throw new AppError(400, "Email and Password are required ")       
    }
    const normalizeEmail = email.toLowerCase().trim()
   const user = await findUserByEmailWithPassword(normalizeEmail)

    if(!user || !user?.password_hash){
        throw new AppError(401, "Wrong email or password")
    }

    const isPasswordValid = await bcrypt.compare(password,user.password_hash)

    if(!isPasswordValid){
         throw new AppError(401, "Wrong email or password")
    }

    const accessToken = signAccessToken({
        userId:user.id,
        email:user.email,
        role:user.role
    })

    const refreshToken = await createRefreshToken(user.id)

    return {accessToken, refreshToken}
}

export const loginWithGoogle = async(idToken: string | undefined):Promise<{accessToken:string, refreshToken:string}> =>{
    if(!idToken){
        throw new AppError(400, "Google ID token is required")
    }

    const { googleId, email } = await verifyGoogleIdToken(idToken)

    let user = await findUserByGoogleId(googleId)

    if(!user){
        const existingEmailUser = await findByUserEmail(email)

        if(existingEmailUser){
            throw new AppError(409, "An account with this email already exists. Please log in with your password.")
        }

        user = await createGoogleUser(email, googleId)
    }

    const accessToken = signAccessToken({
        userId:user.id,
        email:user.email,
        role:user.role
    })

    const refreshToken = await createRefreshToken(user.id)

    return {accessToken, refreshToken}
}

export const logoutUser = async(refreshToken: string | undefined):Promise<void> =>{
    if(!refreshToken){
        return
    }

    await deleteRefreshToken(refreshToken)
}

export const refreshAccessToken = async(refreshToken: string | undefined):Promise<{accessToken:string, refreshToken:string}> =>{
    if(!refreshToken){
        throw new AppError(401, "Refresh token missing")
    }

    const result = await rotateRefreshToken(refreshToken)

    if(result === "REUSE_DETECTED"){
        logger.warn({ msg: "Refresh token reuse detected, session revoked" })
        throw new AppError(401, "Session revoked due to suspicious activity, please log in again")
    }

    if(!result){
        throw new AppError(401, "Invalid or expired refresh token")
    }

    const user = await findUserById(result.userId)

    if(!user){
        throw new AppError(401, "Invalid or expired refresh token")
    }

    const accessToken = signAccessToken({
        userId:user.id,
        email:user.email,
        role:user.role
    })

    return {accessToken, refreshToken:result.refreshToken}
}