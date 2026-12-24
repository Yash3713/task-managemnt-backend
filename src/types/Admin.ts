import { PaginationQuery } from "./pagination"

export type AdminTaskListQuery = PaginationQuery & {
    search?:string,
    status?:string
}