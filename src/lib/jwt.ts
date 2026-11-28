import jwt, { SignOptions } from "jsonwebtoken";
import { jwtTokenPayload } from "../types/User";
import { env } from "../config/env";
import { AppError } from "../errors/AppError";


export const signAccessToken = (payload: jwtTokenPayload):string =>{
    const options: SignOptions ={
        expiresIn: env.jwtSecretExpiresIn as SignOptions['expiresIn']
    }

    return jwt.sign(payload,env.jwtSecret,options)
}

export const verifyAccessToken = (token:string):jwtTokenPayload =>{
    try {
            return jwt.verify(token,env.jwtSecret) as jwtTokenPayload
        
    } catch (error) {
        throw new AppError(401,"Invalid or expired token ")
    }
}