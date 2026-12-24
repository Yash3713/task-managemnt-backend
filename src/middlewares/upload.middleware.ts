import multer, { FileFilterCallback, MulterError } from "multer"
import { NextFunction, Request, Response } from "express"
import { AppError } from "../errors/AppError"

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"]
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
const MAX_FILES = 5

const fileFilter = (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        return cb(new AppError(400, "Unsupported file type. Allowed types: jpeg, png, webp, pdf"))
    }
    cb(null, true)
}

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_FILE_SIZE_BYTES,
        files: MAX_FILES
    },
    fileFilter
})

const uploadTaskAttachmentsRaw = upload.array("attachments", MAX_FILES)

export const uploadTaskAttachments = (req: Request, res: Response, next: NextFunction) => {
    uploadTaskAttachmentsRaw(req, res, (err: unknown) => {
        if (err instanceof MulterError) {
            if (err.code === "LIMIT_FILE_SIZE") {
                return next(new AppError(400, "Each file must be 5MB or smaller"))
            }
            if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
                return next(new AppError(400, `A maximum of ${MAX_FILES} attachments is allowed`))
            }
            return next(new AppError(400, err.message))
        }
        if (err) {
            return next(err)
        }
        next()
    })
}
