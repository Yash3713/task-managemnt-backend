export type Task ={
    id:string,
    status:string,
    title:string,
    user_id:string,
    created_at:Date,
    updated_at:Date,
    assigned_admin_id: string | null,
    assignee_email?: string | null,
    attachments?: TaskAttachment[]
}

export type TaskAttachment = {
    id: string,
    task_id: string,
    file_url: string,
    cloudinary_public_id: string,
    mime_type: string,
    file_size: number,
    created_at: Date
}
