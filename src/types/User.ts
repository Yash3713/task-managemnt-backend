export  type User ={
    id:string,
    email:string,
    role:string, 
    created_at:Date;
}

export type DbUserRow = {
      id:string,
    email:string,
    role:string, 
    created_at:Date;
}

export type DbUserWithpasswordHashedRow = {
    id: string,
    email: string,
    role:string,
    password_hash : string|null
}

export type jwtTokenPayload= {
    userId: string,
    email:string,
    role:string
}