import { v2 as cloudinary } from 'cloudinary'

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export default cloudinary

// Upload image buffer to Cloudinary
export async function uploadToCloudinary(
  buffer: Buffer,
  filename: string,
  folder: string = 'passport-photos'
): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: filename,
        resource_type: 'image',
        // Optional: Auto-delete after 24 hours
        // expires_at: Math.floor(Date.now() / 1000) + 86400,
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', error)
          reject(error)
        } else {
          resolve(result!.secure_url)
        }
      }
    )
    uploadStream.end(buffer)
  })
}

// Upload PDF to Cloudinary
export async function uploadPdfToCloudinary(
  buffer: Buffer,
  filename: string
): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'passport-photos/pdfs',
        public_id: filename,
        resource_type: 'raw', // For PDFs
        format: 'pdf',
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary PDF upload error:', error)
          reject(error)
        } else {
          resolve(result!.secure_url)
        }
      }
    )
    uploadStream.end(buffer)
  })
}
