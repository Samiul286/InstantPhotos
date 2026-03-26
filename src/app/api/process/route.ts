import { NextRequest, NextResponse } from 'next/server'
import { PDFDocument, rgb } from 'pdf-lib'
import sharp from 'sharp'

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
    
    // Determine file extension from original filename or default to jpg
    const fileExtension = originalFileName?.split('.').pop()?.toLowerCase() || 'jpg'
    const mimeType = fileExtension === 'png' ? 'image/png' : 'image/jpeg'
    const fileName = `image.${fileExtension}`
    
    formData.append('image_file', new Blob([new Uint8Array(imageBuffer)], { type: mimeType }), fileName)
    formData.append('size', 'auto')
    formData.append('format', 'png')

    console.log('Calling remove.bg API with:', {
      fileName,
      mimeType,
      imageSize: imageBuffer.length,
      apiKeyPrefix: apiKey.substring(0, 8) + '...'
    })

    const response = await fetch('https://api.remove.bg/v1.0/removebg', {
      method: 'POST',
      headers: {
        'X-Api-Key': apiKey,
      },
      body: formData,
    })

    if (response.status === 402) {
      console.error('Invalid API key or insufficient credits')
      throw new Error('INVALID_API_KEY')
    }

    if (response.status === 429) {
      console.error('API rate limit exceeded')
      throw new Error('QUOTA_EXCEEDED')
    }

    if (response.status === 400) {
      const errorText = await response.text()
      console.error('Bad request to remove.bg:', errorText)
      throw new Error('INVALID_IMAGE')
    }

    if (!response.ok) {
      const errorText = await response.text()
      console.error('remove.bg API error:', response.status, errorText)
      
      // Try to parse the error response
      try {
        const errorData = JSON.parse(errorText)
        console.error('remove.bg error details:', errorData)
      } catch (e) {
        console.error('Could not parse error response as JSON')
      }
      
      throw new Error('BACKGROUND_REMOVAL_FAILED')
    }

    const arrayBuffer = await response.arrayBuffer()
    const resultBuffer = Buffer.from(arrayBuffer)
    
    console.log('Background removal successful, result size:', resultBuffer.length, 'bytes')
    
    return resultBuffer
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
  try {
    // Get image metadata to calculate proper dimensions
    const metadata = await sharp(imageBuffer).metadata()
    const originalWidth = metadata.width || 1
    const originalHeight = metadata.height || 1
    
    // Calculate aspect ratios
    const targetRatio = width / height
    const imageRatio = originalWidth / originalHeight
    
    // Determine resize dimensions to fit the image properly
    let resizeWidth: number
    let resizeHeight: number
    
    if (imageRatio > targetRatio) {
      // Image is wider - fit to width
      resizeWidth = width
      resizeHeight = Math.round(width / imageRatio)
    } else {
      // Image is taller - fit to height
      resizeHeight = height
      resizeWidth = Math.round(height * imageRatio)
    }
    
    // First, flatten transparency with selected background color
    const imageWithBackground = await sharp(imageBuffer)
      .flatten({ background: backgroundColor })
      .resize(resizeWidth, resizeHeight, {
        fit: 'cover',
        position: 'center'
      })
      .toBuffer()
    
    // Calculate padding to center the image
    const padLeft = Math.floor((width - resizeWidth) / 2)
    const padRight = Math.ceil((width - resizeWidth) / 2)
    const padTop = Math.floor((height - resizeHeight) / 2)
    const padBottom = Math.ceil((height - resizeHeight) / 2)
    
    // Add padding to reach target dimensions, then add border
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
  } catch (error) {
    console.error('Image processing error:', error)
    throw error
  }
}

// Calculate grid layout for photos on A4 page
function calculateGridLayout(
  photoWidthPx: number,
  photoHeightPx: number,
  spacingPx: number
): { cols: number; rows: number; photoWidthPt: number; photoHeightPt: number } {
  // Convert pixel dimensions to points (assuming 300 DPI)
  const photoWidthPt = (photoWidthPx / DPI) * 72
  const photoHeightPt = (photoHeightPx / DPI) * 72
  const spacingPt = (spacingPx / DPI) * 72

  // Calculate margins (10mm on each side)
  const marginPt = 10 * MM_TO_PT
  const availableWidth = A4_WIDTH_PT - 2 * marginPt
  const availableHeight = A4_HEIGHT_PT - 2 * marginPt

  // Calculate how many photos fit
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

  console.log(`Layout: ${cols}x${rows} = ${photosPerPage} photos per page`)
  console.log(`Total images: ${processedPhotos.length}`)

  // Process photos in pages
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
        // Draw a placeholder rectangle if image fails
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
    
    // Get API key from form data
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
    
    // Parse background color from "r,g,b" format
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

    console.log(`Processing ${images.length} images with API key: ${apiKey.substring(0, 8)}...`)

    // Process each image
    const processedPhotos: Buffer[] = []

    for (const { file, copies } of images) {
      try {
        // Convert file to buffer
        const arrayBuffer = await file.arrayBuffer()
        const imageBuffer = Buffer.from(arrayBuffer)

        console.log(`Processing image: ${file.name}, size: ${imageBuffer.length} bytes, type: ${file.type}`)

        // 1. Remove background
        const bgRemovedBuffer = await removeBackground(imageBuffer, apiKey, file.name)
        console.log(`✓ Background removed for ${file.name}`)
        console.log(`  Original size: ${imageBuffer.length} bytes`)
        console.log(`  After bg removal: ${bgRemovedBuffer.length} bytes`)

        // 2. Resize and add border with selected background color
        const processedBuffer = await processImage(
          bgRemovedBuffer,
          settings.width,
          settings.height,
          settings.border,
          settings.backgroundColor
        )
        console.log(`✓ Image processed for ${file.name}, final size: ${processedBuffer.length} bytes`)

        // 3. Add copies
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

    // 4. Generate PDF
    const pdfBuffer = await generatePDF(processedPhotos, settings)

    // Return PDF directly
    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="passport-photos.pdf"',
      },
    })
  } catch (error) {
    console.error('Processing error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}