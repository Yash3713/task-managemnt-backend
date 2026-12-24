export type PaginationQuery = {
    page?: unknown
    limit?: unknown
}

export type Paginated<T> = {
    items: T[]
    page: number
    limit: number
    total: number
    totalPages: number
}
