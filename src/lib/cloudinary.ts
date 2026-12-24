import { AppError } from "../errors/AppError"
import { v2 as cloudinary, UploadApiErrorResponse, UploadApiResponse } from "cloudinary"
import { env } from "../config/env"
import { Readable } from "stream"

type UploadResult = {
    secureUrl:string,
    publicId:string
}

type ResourceType = "image" | "raw"

cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret
})

export const uploadToCloudinary = async(buffer: Buffer, options:{folder: string, resourceType: ResourceType}) : Promise<UploadResult> =>{
    if(!buffer || buffer.length === 0){
        throw new AppError(400, "No file buffer provided for upload")
    }

    return new Promise<UploadResult>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: options.folder,
                resource_type: options.resourceType
            },
            (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
                if (error || !result) {
                    return reject(new AppError(500, error?.message ?? "Failed to upload file to Cloudinary"))
                }
                resolve({
                    secureUrl: result.secure_url,
                    publicId: result.public_id
                })
            }
        )

        Readable.from(buffer).pipe(uploadStream)
    })
}

export const uploadTaskAttachment = async(buffer: Buffer, mimeType: string): Promise<UploadResult> => {
    const resourceType: ResourceType = mimeType === "application/pdf" ? "raw" : "image"

    return uploadToCloudinary(buffer, {
        folder: "task-attachments",
        resourceType
    })
}

export const deleteFromCloudinary = async(publicId: string, resourceType: ResourceType = "image"): Promise<void> => {
    if(!publicId){
        throw new AppError(400, "No publicId provided for deletion")
    }

    try {
        await cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
    } catch (error) {
        throw new AppError(500, "Failed to delete file from Cloudinary")
    }
}
