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

export const findAllUsers = async(filters: { search?: string, role?: string, page: number, limit: number }): Promise<{ users: DbUserRow[], total: number }> =>{

    const conditions: string[] = []
    const values: unknown[] = []

    let paramIndex = 1

    if(filters.search){
        conditions.push(`email ILIKE $${paramIndex}`)
        values.push(`%${filters.search}%`)
        paramIndex++
    }

    if(filters.role){
        conditions.push(`role = $${paramIndex}`)
        values.push(filters.role)
        paramIndex++
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : ""

    const offset = (filters.page - 1) * filters.limit

    const [usersResult, countResult] = await Promise.all([
        pool.query<DbUserRow>(
            `
            SELECT id, email, role, created_at
            FROM users
            ${whereClause}
            ORDER BY created_at DESC
            LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
            `,
            [...values, filters.limit, offset]
        ),
        pool.query<{ count: string }>(
            `
            SELECT COUNT(*)
            FROM users
            ${whereClause}
            `,
            values
        )
    ])

    return { users: usersResult.rows, total: Number(countResult.rows[0].count) }
}

export const updateUserRole = async(id:string, role:string): Promise<DbUserRow | null> =>{

    const result = await pool.query<DbUserRow>(
        "UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, role, created_at",
        [role, id]
    )

    return result.rows[0] ?? null
}