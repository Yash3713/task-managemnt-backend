export type Task ={
    id:string,
    status:string,
    title:string,
    created_at:Date,
    updated_at:Date,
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
