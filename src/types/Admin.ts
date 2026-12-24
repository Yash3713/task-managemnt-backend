import { PaginationQuery } from "./pagination"

export type AdminTaskListQuery = PaginationQuery & {
    search?:string,
    status?:string
}

export type AdminUserListQuery = PaginationQuery & {
    search?:string,
    role?:string
}