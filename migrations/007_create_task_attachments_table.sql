

CREATE TABLE task_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    task_id UUID NOT NULL REFERENCES support_tasks(id) ON DELETE CASCADE,

    file_url TEXT NOT NULL,
    cloudinary_public_id TEXT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size INTEGER NOT NULL,

    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
