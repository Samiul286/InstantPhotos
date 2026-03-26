import { NextRequest, NextResponse } from 'next/server'
import { PDFDocument, rgb } from 'pdf-lib'

// A4 dimensions at 300 DPI (in points: 1 point = 1/72 inch)
const A4_WIDTH_PT = 595.28 // 210mm
const A4_HEIGHT_PT = 841.89 // 297mm
const DPI = 300
const MM_TO_PT = 2.83465 // 1mm = 2.83465 points

interface ImageInfo {
  base64: string
  width: number
  height: number
}

interface GeneratePDFRequest {
  images: ImageInfo[]
  settings: {
    width: number
    height: number
    spacing: number
    border: number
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

export async function POST(request: NextRequest) {
  try {
    const body: GeneratePDFRequest = await request.json()
    const { images, settings } = body

    if (!images || images.length === 0) {
      return NextResponse.json(
        { error: 'No images provided' },
        { status: 400 }
      )
    }

    const pdfDoc = await PDFDocument.create()

    // Include border in dimensions
    const totalWidth = settings.width + settings.border * 2
    const totalHeight = settings.height + settings.border * 2

    const { cols, rows, photoWidthPt, photoHeightPt } = calculateGridLayout(
      totalWidth,
      totalHeight,
      settings.spacing
    )

    const photosPerPage = cols * rows
    const marginPt = 10 * MM_TO_PT
    const spacingPt = (settings.spacing / DPI) * 72

    console.log(`Layout: ${cols}x${rows} = ${photosPerPage} photos per page`)
    console.log(`Total images: ${images.length}`)

    // Process images in pages
    for (let i = 0; i < images.length; i += photosPerPage) {
      const page = pdfDoc.addPage([A4_WIDTH_PT, A4_HEIGHT_PT])
      const pageImages = images.slice(i, i + photosPerPage)

      for (let j = 0; j < pageImages.length; j++) {
        const row = Math.floor(j / cols)
        const col = j % cols

        const x = marginPt + col * (photoWidthPt + spacingPt)
        const y = A4_HEIGHT_PT - marginPt - (row + 1) * photoHeightPt - row * spacingPt

        try {
          // Extract base64 data
          const base64Data = pageImages[j].base64.replace(/^data:image\/\w+;base64,/, '')
          const imageBytes = Buffer.from(base64Data, 'base64')

          // Try to embed as JPEG first, then PNG
          let image
          try {
            image = await pdfDoc.embedJpg(imageBytes)
          } catch {
            try {
              image = await pdfDoc.embedPng(imageBytes)
            } catch {
              console.error('Could not embed image as JPG or PNG')
              // Draw placeholder
              page.drawRectangle({
                x,
                y,
                width: photoWidthPt,
                height: photoHeightPt,
                color: rgb(0.9, 0.9, 0.9),
                borderColor: rgb(0.7, 0.7, 0.7),
                borderWidth: 1,
              })
              continue
            }
          }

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

    const pdfBytes = await pdfDoc.save()
    const pdfBase64 = Buffer.from(pdfBytes).toString('base64')

    return NextResponse.json({
      success: true,
      pdf: pdfBase64,
      pages: Math.ceil(images.length / photosPerPage),
      layout: { cols, rows }
    })
  } catch (error) {
    console.error('PDF generation error:', error)
    return NextResponse.json(
      { error: 'Failed to generate PDF', details: String(error) },
      { status: 500 }
    )
  }
}
