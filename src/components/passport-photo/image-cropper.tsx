'use client'

import { useState, useRef, useCallback } from 'react'
import ReactCrop, { type Crop, centerCrop, makeAspectCrop } from 'react-image-crop'
import 'react-image-crop/dist/ReactCrop.css'
import { Button } from '@/components/ui/button'
import { X, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react'
import { usePassportStore } from '@/store/passport-store'
import { toast } from 'sonner'

// Passport photo aspect ratio (384:472 = 96:118 = 48:59)
const PASSPORT_ASPECT = 384 / 472

function centerAspectCrop(
  mediaWidth: number,
  mediaHeight: number,
  aspect: number,
): Crop {
  return centerCrop(
    makeAspectCrop(
      {
        unit: '%',
        width: 80,
      },
      aspect,
      mediaWidth,
      mediaHeight,
    ),
    mediaWidth,
    mediaHeight,
  )
}

export function ImageCropper() {
  const { photos, selectedPhotoId, ui, setUIState, updatePhoto } = usePassportStore()
  const [crop, setCrop] = useState<Crop>()
  const [completedCrop, setCompletedCrop] = useState<Crop>()
  const [scale, setScale] = useState(1)
  const [rotate, setRotate] = useState(0)
  const imgRef = useRef<HTMLImageElement>(null)
  const previewCanvasRef = useRef<HTMLCanvasElement>(null)

  const selectedPhoto = photos.find(p => p.id === selectedPhotoId)

  const onImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const { width, height } = e.currentTarget
    setCrop(centerAspectCrop(width, height, PASSPORT_ASPECT))
  }, [])

  const handleClose = () => {
    setUIState({ showCropper: false })
    setScale(1)
    setRotate(0)
  }

  const handleApplyCrop = async () => {
    const image = imgRef.current
    const previewCanvas = previewCanvasRef.current
    
    if (!image || !previewCanvas || !completedCrop || !selectedPhotoId || !selectedPhoto) {
      return
    }

    const ctx = previewCanvas.getContext('2d')
    if (!ctx) return

    const scaleX = image.naturalWidth / image.width
    const scaleY = image.naturalHeight / image.height
    
    const cropX = completedCrop.x * scaleX
    const cropY = completedCrop.y * scaleY
    const cropWidth = completedCrop.width * scaleX
    const cropHeight = completedCrop.height * scaleY

    // Set canvas size to desired output size (384x472 for passport photo)
    const outputWidth = 384
    const outputHeight = 472
    previewCanvas.width = outputWidth
    previewCanvas.height = outputHeight

    ctx.save()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, outputWidth, outputHeight)
    
    // Apply transformations
    ctx.translate(outputWidth / 2, outputHeight / 2)
    ctx.rotate((rotate * Math.PI) / 180)
    ctx.scale(scale, scale)
    ctx.translate(-outputWidth / 2, -outputHeight / 2)

    // Draw the cropped portion
    ctx.drawImage(
      image,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      0,
      0,
      outputWidth,
      outputHeight
    )
    
    ctx.restore()

    // Convert canvas to blob URL and File
    previewCanvas.toBlob((blob) => {
      if (blob && selectedPhotoId) {
        const croppedPreview = URL.createObjectURL(blob)
        const croppedFile = new File([blob], `cropped-${selectedPhoto.file.name}`, { 
          type: 'image/jpeg' 
        })
        
        updatePhoto(selectedPhotoId, { 
          croppedPreview,
          croppedFile,
          cropData: completedCrop 
        })
        handleClose()
        toast.success('Photo cropped successfully')
      }
    }, 'image/jpeg', 0.95)
  }

  const handleReset = () => {
    setScale(1)
    setRotate(0)
    if (imgRef.current) {
      const { width, height } = imgRef.current
      setCrop(centerAspectCrop(width, height, PASSPORT_ASPECT))
    }
  }

  if (!ui.showCropper || !selectedPhoto) return null

  return (
    <div 
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(28,26,23,0.7)',
        backdropFilter: 'blur(6px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px'
      }}
      onClick={handleClose}
    >
      <div 
        style={{
          background: 'var(--warm-white)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          padding: '24px',
          maxWidth: '540px',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          boxShadow: 'var(--shadow-lg)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{
            fontFamily: 'var(--font-playfair), serif',
            fontSize: '1.3rem',
            fontWeight: 700,
            color: 'var(--text-dark)'
          }}>
            Crop Photo
          </h3>
          <Button
            onClick={handleClose}
            variant="ghost"
            size="sm"
            style={{
              background: 'var(--sand)',
              border: 'none',
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-mid)',
              padding: 0
            }}
          >
            <X size={18} />
          </Button>
        </div>

        {/* Controls */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '12px', 
          marginBottom: '16px',
          flexWrap: 'wrap',
          padding: '12px',
          background: 'var(--cream)',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ZoomOut size={16} style={{ color: 'var(--text-light)' }} />
            <input
              type="range"
              min="50"
              max="200"
              value={scale * 100}
              onChange={(e) => setScale(parseInt(e.target.value) / 100)}
              style={{ width: '100px' }}
            />
            <ZoomIn size={16} style={{ color: 'var(--text-light)' }} />
            <span style={{ fontSize: '0.85rem', color: 'var(--text-mid)', width: '45px' }}>
              {Math.round(scale * 100)}%
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <RotateCcw size={16} style={{ color: 'var(--text-light)' }} />
            <input
              type="range"
              min="0"
              max="360"
              value={rotate + 180}
              onChange={(e) => setRotate(parseInt(e.target.value) - 180)}
              style={{ width: '100px' }}
            />
            <span style={{ fontSize: '0.85rem', color: 'var(--text-mid)', width: '35px' }}>
              {rotate}°
            </span>
          </div>

          <Button
            onClick={handleReset}
            variant="outline"
            size="sm"
            style={{
              fontSize: '0.85rem',
              padding: '6px 14px',
              background: 'var(--warm-white)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-mid)'
            }}
          >
            Reset
          </Button>
        </div>

        {/* Cropper */}
        <div style={{
          maxHeight: '400px',
          overflow: 'hidden',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border)',
          background: 'var(--cream)'
        }}>
          <ReactCrop
            crop={crop}
            onChange={(c) => setCrop(c)}
            onComplete={(c) => setCompletedCrop(c)}
            aspect={PASSPORT_ASPECT}
            minWidth={50}
            minHeight={50}
          >
            <img
              ref={imgRef}
              src={selectedPhoto.preview}
              alt="Crop preview"
              style={{
                transform: `scale(${scale}) rotate(${rotate}deg)`,
                maxHeight: '400px',
                maxWidth: '100%',
                transformOrigin: 'center',
                display: 'block'
              }}
              onLoad={onImageLoad}
            />
          </ReactCrop>
        </div>

        {/* Info */}
        <div style={{
          fontSize: '0.8rem',
          color: 'var(--text-light)',
          marginTop: '12px',
          textAlign: 'center'
        }}>
          Passport photo ratio: 35mm × 45mm (384×472 pixels at 300 DPI)
        </div>

        {/* Actions */}
        <div style={{ 
          display: 'flex', 
          gap: '10px', 
          marginTop: '16px', 
          justifyContent: 'flex-end' 
        }}>
          <Button
            onClick={handleClose}
            style={{
              padding: '10px 20px',
              background: 'var(--sand)',
              color: 'var(--text-mid)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            variant="outline"
          >
            Cancel
          </Button>
          <Button
            onClick={handleApplyCrop}
            style={{
              padding: '10px 22px',
              background: 'var(--accent)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.88rem',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(200,119,58,0.3)',
              transition: 'all 0.25s'
            }}
          >
            Crop & Save
          </Button>
        </div>

        {/* Hidden canvas for processing */}
        <canvas ref={previewCanvasRef} style={{ display: 'none' }} />
      </div>
    </div>
  )
}
