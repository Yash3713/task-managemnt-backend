import { Router } from "express";
import { Request,Response } from "express";
import { loginUser, loginWithGoogle, logoutUser, refreshAccessToken, registerUser } from "../services/auth.services";
import { env } from "../config/env";
import { authenticate } from "../middlewares/auth.middleware";
import { googleLoginRateLimiter, loginRateLimiter, refreshRateLimiter, signupRateLimiter } from "../middlewares/rateLimit.middleware";

export const authRouter=  Router()

const REFRESH_TOKEN_COOKIE_NAME = "refreshToken"
const REFRESH_TOKEN_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "strict" as const,
    path: "/api/auth",
    maxAge: env.refreshTokenExpiresInDays * 24 * 60 * 60 * 1000,
}


authRouter.post("/signUp", signupRateLimiter, async(req:Request, res:Response, next)=>{
    try {
        const {email,password} = req.body ?? {};

        await registerUser(email,password)

        res.status(201).json({
            success: true,
            message:"User Registerd Successfully "
        })
        
    } catch (error) {
        next(error)
    }

})

authRouter.post("/login", loginRateLimiter, async(req,res,next)=>{
   try {
     const{email,password}= req.body ??{}

     const {accessToken, refreshToken} = await loginUser(email,password)

     res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS)

     res.status(200).json({
         success: true,
         message:"User LoggedIn  Successfully ",
         data:{accessToken}
     })

   } catch (error) {
        next(error)
   }

})

authRouter.post("/google", googleLoginRateLimiter, async(req:Request, res:Response, next)=>{
    try {
        const { idToken } = req.body ?? {}

        const { accessToken, refreshToken } = await loginWithGoogle(idToken)

        res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, REFRESH_TOKEN_COOKIE_OPTIONS)

        res.status(200).json({
            success: true,
            message: "User LoggedIn Successfully ",
            data: { accessToken }
        })

    } catch (error) {
        next(error)
    }
})

authRouter.post("/refresh-token", refreshRateLimiter, async(req:Request, res:Response, next)=>{
    try {
        const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME]

        const { accessToken, refreshToken: newRefreshToken } = await refreshAccessToken(refreshToken)

        res.cookie(REFRESH_TOKEN_COOKIE_NAME, newRefreshToken, REFRESH_TOKEN_COOKIE_OPTIONS)

        res.status(200).json({
            success: true,
            message: "Access token refreshed successfully ",
            data: { accessToken }
        })

    } catch (error) {
        next(error)
    }

})

authRouter.post("/logout", async(req:Request, res:Response, next)=>{
    try {
        const refreshToken = req.cookies?.[REFRESH_TOKEN_COOKIE_NAME]

        await logoutUser(refreshToken)

        res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, { path: REFRESH_TOKEN_COOKIE_OPTIONS.path })

        res.status(200).json({
            success: true,
            message: "User Logged Out Successfully ",
        })

    } catch (error) {
        next(error)
    }

})


authRouter.get("/me",authenticate,(req,res)=>{
    res.status(200).json({
        success:true,
        data:{
            user:req.user
        }
    })
})