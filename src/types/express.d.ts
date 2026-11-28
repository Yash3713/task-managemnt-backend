import { jwtTokenPayload } from "./User";


declare global {
    namespace Express {
        interface Request{
            user?: jwtTokenPayload
        }
    }
}

export {}