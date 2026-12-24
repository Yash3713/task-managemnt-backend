# Image / Document Uploads Plan

## Context
`multer` and `cloudinary` are already installed, and `src/lib/cloudinary.ts` already has a working
stream-based upload helper (previously named/scoped for banners) plus a delete helper. The `banners`
table existed in migrations (004) but had no code using it, so it is dropped as part of this plan.
This plan wires up one upload flow:

**User task attachments** — a user can attach an image/screenshot/document when creating a
support task. **1:many** (a task can have multiple attachments). Cloudinary is used for storage.

## Shared constraints
- Max file size: **5 MB** per file (enforced by multer `limits.fileSize`).
- Allowed types: images (`image/jpeg`, `image/png`, `image/webp`) + documents (`application/pdf`).
  Rejected via multer `fileFilter` with a 400 error (not a generic multer error).
- Cloudinary `resource_type`: `"image"` for images, `"raw"` for PDFs — determined from mimetype,
  not from the file extension.

## Cloudinary helper changes (`src/lib/cloudinary.ts`)
- Generalized `uploadBannerImageToCloudinary` into `uploadToCloudinary(buffer, { folder, resourceType })`.
- Renamed `deleteImageFromCloudinary` to `deleteFromCloudinary(publicId, resourceType?)`, now passing
  `resource_type` through to `cloudinary.uploader.destroy` (required for non-image assets like PDFs).
- Added `uploadTaskAttachment(buffer, mimeType)` wrapper: folder `task-attachments`, picks
  `resourceType` from mimetype (`application/pdf` → `"raw"`, else `"image"`).

## User task attachments (1:many)

### DB
Migrations:
- `006_drop_banners_table.sql` — drops the unused `banners` table.
- `007_create_task_attachments_table.sql`:
```sql
CREATE TABLE task_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES support_tasks(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    cloudinary_public_id TEXT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    file_size INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### Middleware
`src/middlewares/upload.middleware.ts` — `uploadTaskAttachments = multer({ storage: memoryStorage,
limits: { fileSize: 5MB, files: 5 }, fileFilter }).array("attachments", 5)`.

### Flow changes
- `POST /api/task` (`user.task.routes.ts`) switches from JSON-only to accepting
  `multipart/form-data`: `title` field + optional `attachments` files. Add `uploadTaskAttachments`
  middleware before the existing handler.
- `user.task.services.ts` create flow, inside a single `pg` transaction (`BEGIN`/`COMMIT`):
  1. Insert the `support_tasks` row (existing logic, unchanged).
  2. For each uploaded file, upload to Cloudinary (`uploadTaskAttachment`), then insert a
     `task_attachments` row.
  3. If any step after the task insert fails, `ROLLBACK` the transaction and best-effort delete any
     Cloudinary assets already uploaded in this request (compensating cleanup — Cloudinary has no
     transactional guarantee, so this is "best effort, not guaranteed", same as any external-service
     + DB combo).
- `user.task.repository.ts` gains `insertTaskAttachment(client, { taskId, fileUrl, publicId,
  mimeType, fileSize })`, taking the same transaction client used for the task insert.
- `GET /api/task/:taskId` and `GET /api/task/` now also fetch and include `attachments: [...]` via a
  join/second query, scoped the same way existing task queries are scoped to `user_id`.



## Env / config
No new env vars needed — `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` already exist in
`src/config/env.ts`.

## Verification
- Create a task with 2 image attachments + 1 PDF via multipart request; confirm all 3 rows in
  `task_attachments` and all 3 assets visible in the Cloudinary `task-attachments` folder.
- Attempt a 6 MB file and a `.exe` file; confirm both are rejected with a 400, not a 500.
- Force a DB failure after Cloudinary upload (e.g. temporarily break the insert) and confirm the
  compensating Cloudinary delete fires and no orphaned task/attachment rows remain.
