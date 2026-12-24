import { pool } from "../lib/db"
import { DbUserRow, DbUserWithpasswordHashedRow, User } from "../types/User"

export const findByUserEmail =async (email:string):Promise<User> =>{

    const result = await pool.query<DbUserRow>(
        "SELECT id, email, role , created_at FROM users WHERE email = $1",[email]
    )
    return result.rows[0] ?? null 
}


export const createUser = async(email:string, password:string): Promise<User> =>{

    const result = await pool.query<DbUserRow>(
        "INSERT INTO users (email, password_hash) VALUES ($1,$2)  RETURNING id,email,role,created_at ", [email,password]
    )
    return result.rows[0]
}


export const findUserByEmailWithPassword =async(email:string): Promise<DbUserWithpasswordHashedRow | null > =>{

    const result = await pool.query<DbUserWithpasswordHashedRow>(
        "SELECT id,email,password_hash,role  FROM users WHERE email= $1  LIMIT 1", [email]
    )

    return result.rows[0] ?? null
}

//for redis and refresh Token
export const findUserById = async(id:string): Promise<DbUserRow | null> =>{

    const result = await pool.query<DbUserRow>(
        "SELECT id, email, role, created_at FROM users WHERE id = $1 LIMIT 1", [id]
    )

    return result.rows[0] ?? null
}

export const updateUserRole = async(id:string, role:string): Promise<DbUserRow | null> =>{

    const result = await pool.query<DbUserRow>(
        "UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, role, created_at",
        [role, id]
    )

    return result.rows[0] ?? null
}