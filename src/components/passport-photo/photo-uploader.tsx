'use client'

import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, Crop as CropIcon, X } from 'lucide-react'
import { usePassportStore, generateId, type PhotoItem } from '@/store/passport-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export function PhotoUploader() {
  const { photos, addPhotos, removePhoto, updatePhoto, setSelectedPhoto, setUIState } = usePassportStore()

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newPhotos: PhotoItem[] = acceptedFiles.map(file => ({
      id: generateId(),
      file,
      preview: URL.createObjectURL(file),
      copies: 6, // Default copy count as per template
      processed: false
    }))
    
    addPhotos(newPhotos)
  }, [addPhotos])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/webp': ['.webp']
    },
    maxSize: 10 * 1024 * 1024, // 10MB max
    multiple: true
  })

  const handleCropClick = (photoId: string) => {
    setSelectedPhoto(photoId)
    setUIState({ showCropper: true })
  }

  const handleCopyCountChange = (photoId: string, copies: number) => {
    updatePhoto(photoId, { copies: Math.max(1, Math.min(54, copies)) })
  }

  return (
    <div>
      {/* Drop Zone */}
      <div
        {...getRootProps()}
        style={{
          border: '2px dashed var(--border)',
          borderRadius: 'var(--radius)',
          padding: '44px 24px',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all 0.25s ease',
          background: isDragActive ? 'var(--accent-light)' : 'var(--cream)',
          borderColor: isDragActive ? 'var(--accent)' : 'var(--border)'
        }}
      >
        <input {...getInputProps()} />
        <div style={{
          width: '56px',
          height: '56px',
          background: 'var(--accent-light)',
          border: '1.5px solid var(--accent-muted)',
          borderRadius: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px',
          transition: 'transform 0.2s',
          transform: isDragActive ? 'scale(1.05)' : 'scale(1)'
        }}>
          <Upload style={{ width: '24px', height: '24px', color: 'var(--accent)' }} />
        </div>
        <h3 style={{
          fontSize: '1rem',
          fontWeight: 600,
          color: 'var(--text-dark)',
          marginBottom: '6px'
        }}>
          {isDragActive ? 'Drop your photos here...' : 'Drag & drop or click to upload'}
        </h3>
        <p style={{
          fontSize: '0.82rem',
          color: 'var(--text-light)'
        }}>
          Multiple photos supported · JPG, PNG, WEBP
        </p>
      </div>

      {/* Photo Cards List */}
      {photos.length > 0 && (
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {photos.map((photo) => (
            <div 
              key={photo.id} 
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                background: 'var(--cream)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '12px 14px',
                transition: 'box-shadow 0.2s, border-color 0.2s'
              }}
              className="animate-slide-in"
            >
              <img 
                src={photo.croppedPreview || photo.preview} 
                style={{
                  width: '52px',
                  height: '64px',
                  objectFit: 'cover',
                  borderRadius: '6px',
                  border: '1px solid var(--border)',
                  flexShrink: 0
                }}
                alt="Uploaded photo"
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: '0.88rem',
                  fontWeight: 500,
                  color: 'var(--text-dark)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {photo.file.name}
                </div>
                <div style={{
                  fontSize: '0.75rem',
                  color: 'var(--text-light)',
                  marginTop: '3px'
                }}>
                  {photo.croppedPreview ? '✅ Cropped' : '⚠️ Original'}
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <label style={{
                  fontSize: '0.72rem',
                  color: 'var(--text-light)',
                  fontWeight: 500,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase'
                }}>
                  Copies
                </label>
                <Input
                  type="number"
                  value={photo.copies}
                  onChange={(e) => handleCopyCountChange(photo.id, parseInt(e.target.value) || 1)}
                  min={1}
                  max={54}
                  style={{
                    width: '60px',
                    padding: '6px',
                    textAlign: 'center',
                    border: '1.5px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--warm-white)',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    color: 'var(--text-dark)'
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <Button
                  onClick={() => handleCropClick(photo.id)}
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '5px 14px',
                    borderRadius: '6px',
                    border: '1px solid var(--accent-muted)',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: 'var(--accent-light)',
                    color: 'var(--accent)'
                  }}
                  variant="ghost"
                  size="sm"
                >
                  Crop
                </Button>
                <Button
                  onClick={() => removePhoto(photo.id)}
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    padding: '5px 14px',
                    borderRadius: '6px',
                    border: '1px solid #f5c5c1',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    background: '#fdf0ef',
                    color: 'var(--red)'
                  }}
                  variant="ghost"
                  size="sm"
                >
                  Remove
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add More Button */}
      {photos.length > 0 && (
        <div style={{ textAlign: 'center', marginTop: '12px' }}>
          <Button
            {...getRootProps()}
            style={{
              fontSize: '0.85rem',
              fontWeight: 500,
              color: 'var(--accent)',
              background: 'var(--accent-light)',
              border: '1px dashed var(--accent-muted)',
              borderRadius: 'var(--radius-sm)',
              padding: '9px 20px',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            variant="ghost"
          >
            + Add more photos
          </Button>
        </div>
      )}
    </div>
  )
}