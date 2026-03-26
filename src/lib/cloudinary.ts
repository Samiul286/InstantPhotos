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

// AI-enhance image using Cloudinary's gen_restore
export async function enhanceImageWithAI(
  buffer: Buffer,
  filename: string
): Promise<{ enhancedUrl: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'passport-photos/enhanced',
        public_id: filename,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary AI enhancement error:', error)
          reject(error)
        } else {
          // Generate enhanced URL with gen_restore transformation
          const enhancedUrl = cloudinary.url(result!.public_id, {
            transformation: [
              { effect: 'gen_restore' }, // AI restoration and sharpening
              { quality: 'auto:best' },
              { fetch_format: 'auto' }
            ]
          })
          
          resolve({
            enhancedUrl,
            publicId: result!.public_id
          })
        }
      }
    )
    uploadStream.end(buffer)
  })
}

// Download enhanced image from Cloudinary URL
export async function downloadEnhancedImage(url: string): Promise<Buffer> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to download enhanced image: ${response.statusText}`)
  }
  const arrayBuffer = await response.arrayBuffer()
  return Buffer.from(arrayBuffer)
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
