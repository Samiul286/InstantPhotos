import { NextRequest, NextResponse } from 'next/server'
import { PDFDocument, rgb } from 'pdf-lib'
import sharp from 'sharp'
import { uploadToCloudinary, uploadPdfToCloudinary } from '@/lib/cloudinary'

// A4 dimensions at 300 DPI (in points: 1 point = 1/72 inch)
const A4_WIDTH_PT = 595.28 // 210mm
const A4_HEIGHT_PT = 841.89 // 297mm
const DPI = 300
const MM_TO_PT = 2.83465 // 1mm = 2.83465 points

// Remove background using remove.bg API
async function removeBackground(imageBuffer: Buffer, apiKey: string, originalFileName?: string): Promise<Buffer> {
  if (!apiKey) {
    throw new Error('No API key provided')
  }

  try {
    const formData = new FormData()
    
    const fileExtension = originalFileName?.split('.').pop()?.toLowerCase() || 'jpg'
    const mimeType = fileExtension === 'png' ? 'image/png' : 'image/jpeg'
    const fileName = `image.${fileExtension}`
    
    formData.append('image_file', new Blob([new Uint8Array(imageBuffer)], { type: mimeType }), fileName)
    formData.append('size', 'auto')
    formData.append('format', 'png')

    const response = await fetch('https://api.remove.bg/v1.0/removebg', {
      method: 'POST',
      headers: {
        'X-Api-Key': apiKey,
      },
      body: formData,
    })

    if (response.status === 402) {
      throw new Error('INVALID_API_KEY')
    }

    if (response.status === 429) {
      throw new Error('QUOTA_EXCEEDED')
    }

    if (response.status === 400) {
      throw new Error('INVALID_IMAGE')
    }

    if (!response.ok) {
      throw new Error('BACKGROUND_REMOVAL_FAILED')
    }

    const arrayBuffer = await response.arrayBuffer()
    return Buffer.from(arrayBuffer)
  } catch (error) {
    console.error('Background removal error:', error)
    throw error
  }
}

// Process single image: resize, add border
async function processImage(
  imageBuffer: Buffer,
  width: number,
  height: number,
  border: number,
  backgroundColor: { r: number; g: number; b: number }
): Promise<Buffer> {
  const metadata = await sharp(imageBuffer).metadata()
  const originalWidth = metadata.width || 1
  const originalHeight = metadata.height || 1
  
  const targetRatio = width / height
  const imageRatio = originalWidth / originalHeight
  
  let resizeWidth: number
  let resizeHeight: number
  
  if (imageRatio > targetRatio) {
    resizeWidth = width
    resizeHeight = Math.round(width / imageRatio)
  } else {
    resizeHeight = height
    resizeWidth = Math.round(height * imageRatio)
  }
  
  const imageWithBackground = await sharp(imageBuffer)
    .flatten({ background: backgroundColor })
    .resize(resizeWidth, resizeHeight, {
      fit: 'cover',
      position: 'center'
    })
    .toBuffer()
  
  const padLeft = Math.floor((width - resizeWidth) / 2)
  const padRight = Math.ceil((width - resizeWidth) / 2)
  const padTop = Math.floor((height - resizeHeight) / 2)
  const padBottom = Math.ceil((height - resizeHeight) / 2)
  
  const processedImage = await sharp(imageWithBackground)
    .extend({
      top: padTop,
      bottom: padBottom,
      left: padLeft,
      right: padRight,
      background: { ...backgroundColor, alpha: 1 },
    })
    .extend({
      top: border,
      bottom: border,
      left: border,
      right: border,
      background: { ...backgroundColor, alpha: 1 },
    })
    .jpeg({ quality: 95 })
    .toBuffer()

  return processedImage
}

// Calculate grid layout for photos on A4 page
function calculateGridLayout(
  photoWidthPx: number,
  photoHeightPx: number,
  spacingPx: number
): { cols: number; rows: number; photoWidthPt: number; photoHeightPt: number } {
  const photoWidthPt = (photoWidthPx / DPI) * 72
  const photoHeightPt = (photoHeightPx / DPI) * 72
  const spacingPt = (spacingPx / DPI) * 72

  const marginPt = 10 * MM_TO_PT
  const availableWidth = A4_WIDTH_PT - 2 * marginPt
  const availableHeight = A4_HEIGHT_PT - 2 * marginPt

  const cols = Math.floor((availableWidth + spacingPt) / (photoWidthPt + spacingPt))
  const rows = Math.floor((availableHeight + spacingPt) / (photoHeightPt + spacingPt))

  return { 
    cols: Math.max(1, cols), 
    rows: Math.max(1, rows), 
    photoWidthPt, 
    photoHeightPt 
  }
}

// Generate PDF with all photos
async function generatePDF(
  processedPhotos: Buffer[],
  settings: { width: number; height: number; spacing: number; border: number }
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create()
  
  const { cols, rows, photoWidthPt, photoHeightPt } = calculateGridLayout(
    settings.width + settings.border * 2,
    settings.height + settings.border * 2,
    settings.spacing
  )
  
  const photosPerPage = cols * rows
  const marginPt = 10 * MM_TO_PT
  const spacingPt = (settings.spacing / DPI) * 72

  for (let i = 0; i < processedPhotos.length; i += photosPerPage) {
    const page = pdfDoc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT])
    const pagePhotos = processedPhotos.slice(i, i + photosPerPage)

    for (let j = 0; j < pagePhotos.length; j++) {
      const row = Math.floor(j / cols)
      const col = j % cols

      const x = marginPt + col * (photoWidthPt + spacingPt)
      const y = A4_HEIGHT_PT - marginPt - (row + 1) * photoHeightPt - row * spacingPt

      try {
        const image = await pdfDoc.embedJpg(pagePhotos[j])
        page.drawImage(image, {
          x,
          y,
          width: photoWidthPt,
          height: photoHeightPt,
        })
      } catch (error) {
        console.error('Error embedding image in PDF:', error)
        page.drawRectangle({
          x,
          y,
          width: photoWidthPt,
          height: photoHeightPt,
          color: rgb(0.9, 0.9, 0.9),
          borderColor: rgb(0.7, 0.7, 0.7),
          borderWidth: 1,
        })
      }
    }
  }

  return Buffer.from(await pdfDoc.save())
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    
    const apiKey = formData.get('remove_bg_api_key') as string
    if (!apiKey) {
      return NextResponse.json(
        { error: 'No API key provided' },
        { status: 400 }
      )
    }

    // Get settings
    const width = parseInt(formData.get('width') as string) || 390
    const height = parseInt(formData.get('height') as string) || 480
    const spacing = parseInt(formData.get('spacing') as string) || 10
    const border = parseInt(formData.get('border') as string) || 2
    const backgroundColorStr = (formData.get('backgroundColor') as string) || '255,255,255'
    
    const [r, g, b] = backgroundColorStr.split(',').map(v => parseInt(v.trim()) || 255)
    const backgroundColor = { r, g, b }

    const settings = { width, height, spacing, border, backgroundColor }

    // Get images and their copy counts
    const images: { file: File; copies: number }[] = []
    let imageIndex = 0

    while (true) {
      const imageFile = formData.get(`image_${imageIndex}`) as File
      const copiesStr = formData.get(`copies_${imageIndex}`) as string
      
      if (!imageFile) break
      
      const copies = parseInt(copiesStr) || 1
      images.push({ file: imageFile, copies })
      imageIndex++
    }

    if (images.length === 0) {
      return NextResponse.json(
        { error: 'No images provided' },
        { status: 400 }
      )
    }

    console.log(`Processing ${images.length} images...`)

    // Process each image and upload to Cloudinary
    const processedPhotos: Buffer[] = []
    const cloudinaryUrls: string[] = []

    for (const { file, copies } of images) {
      try {
        const arrayBuffer = await file.arrayBuffer()
        const imageBuffer = Buffer.from(arrayBuffer)

        // 1. Remove background
        const bgRemovedBuffer = await removeBackground(imageBuffer, apiKey, file.name)
        console.log(`✓ Background removed for ${file.name}`)

        // 2. Resize and add border
        const processedBuffer = await processImage(
          bgRemovedBuffer,
          settings.width,
          settings.height,
          settings.border,
          settings.backgroundColor
        )
        console.log(`✓ Image processed for ${file.name}`)

        // 3. Upload to Cloudinary
        const timestamp = Date.now()
        const filename = `passport-${timestamp}-${file.name.replace(/\.[^/.]+$/, '')}`
        const cloudinaryUrl = await uploadToCloudinary(processedBuffer, filename)
        console.log(`✓ Uploaded to Cloudinary: ${cloudinaryUrl}`)
        
        cloudinaryUrls.push(cloudinaryUrl)

        // 4. Add copies for PDF
        for (let i = 0; i < copies; i++) {
          processedPhotos.push(processedBuffer)
        }
      } catch (error) {
        console.error('Error processing image:', file.name, error)
        
        if (error instanceof Error) {
          if (error.message === 'INVALID_API_KEY') {
            return NextResponse.json(
              { error: 'Invalid or exhausted remove.bg API key' },
              { status: 402 }
            )
          }
          if (error.message === 'QUOTA_EXCEEDED') {
            return NextResponse.json(
              { error: 'API quota exceeded' },
              { status: 429 }
            )
          }
        }
        
        return NextResponse.json(
          { error: 'Cannot detect face/background in one of the images' },
          { status: 410 }
        )
      }
    }

    // 5. Generate PDF
    const pdfBuffer = await generatePDF(processedPhotos, settings)

    // 6. Upload PDF to Cloudinary
    const pdfFilename = `passport-photos-${Date.now()}`
    const pdfUrl = await uploadPdfToCloudinary(pdfBuffer, pdfFilename)
    console.log(`✓ PDF uploaded to Cloudinary: ${pdfUrl}`)

    // Return URLs and PDF
    return NextResponse.json({
      success: true,
      images: cloudinaryUrls,
      pdfUrl: pdfUrl,
      message: 'Images and PDF saved to Cloudinary',
    })
  } catch (error) {
    console.error('Processing error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
