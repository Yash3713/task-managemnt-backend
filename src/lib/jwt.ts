import jwt, { SignOptions } from "jsonwebtoken";
import { jwtTokenPayload } from "../types/User";
import { env } from "../config/env";


export const signAccessToken = (payload: jwtTokenPayload):string =>{
    const options: SignOptions ={
        expiresIn: env.jwtSecretExpiresIn as SignOptions['expiresIn']
    }

    return jwt.sign(payload,env.jwtSecret,options)
}