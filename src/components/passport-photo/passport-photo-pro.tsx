'use client'

import { useState, useCallback } from 'react'
import { usePassportStore } from '@/store/passport-store'
import { PhotoUploader } from '@/components/passport-photo/photo-uploader'
import { ImageCropper } from '@/components/passport-photo/image-cropper'
import { FeedbackForm } from '@/components/passport-photo/feedback-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Camera, 
  Loader2, 
  MessageSquare, 
  Download,
  ChevronDown,
  Eye,
  EyeOff,
  Key,
  Image as ImageIcon,
  CheckCircle
} from 'lucide-react'
import { toast } from 'sonner'

export function PassportPhotoPro() {
  const { 
    photos, 
    advancedSettings, 
    ui, 
    setUIState, 
    clearAllPhotos,
    setGeneratedPdfUrl,
    generatedPdfUrl,
    updateAdvancedSettings
  } = usePassportStore()

  const [showAdvanced, setShowAdvanced] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)

  const handleGenerateSheet = useCallback(async () => {
    if (photos.length === 0) {
      toast.error('Please upload at least one photo')
      return
    }

    if (!apiKey.trim()) {
      toast.error('Please enter your remove.bg API key')
      return
    }

    setUIState({ isGeneratingPDF: true, processingProgress: 0 })

    try {
      // Prepare form data for the API
      const formData = new FormData()
      formData.append('remove_bg_api_key', apiKey.trim())
      
      // Add photos and their copy counts
      photos.forEach((photo, i) => {
        // Use cropped file if available, else original
        formData.append(`image_${i}`, photo.croppedFile || photo.file)
        formData.append(`copies_${i}`, photo.copies.toString())
      })
      
      // Add settings
      formData.append('width', advancedSettings.width.toString())
      formData.append('height', advancedSettings.height.toString())
      formData.append('spacing', advancedSettings.spacing.toString())
      formData.append('border', advancedSettings.border.toString())
      formData.append('backgroundColor', advancedSettings.backgroundColor)

      setUIState({ processingProgress: 30 })

      // Call the API
      const response = await fetch('/api/process', {
        method: 'POST',
        body: formData
      })

      setUIState({ processingProgress: 80 })

      if (response.status === 400) {
        toast.error('Invalid image format or corrupted file')
        return
      }
      
      if (response.status === 402) {
        toast.error('Invalid or exhausted remove.bg API key. Please check and try again.')
        return
      }
      
      if (response.status === 429) {
        toast.error('Server daily quota exceeded. Please try again later.')
        return
      }
      
      if (response.status === 410) {
        toast.error('Cannot detect face/background in one of the images.')
        return
      }
      
      if (response.status === 500) {
        toast.error('Internal error, please try again later.')
        return
      }

      if (!response.ok) {
        throw new Error('Processing failed')
      }

      // Get the PDF blob
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      
      setGeneratedPdfUrl(url)
      setUIState({ processingProgress: 100 })
      
      toast.success('PDF generated successfully!')
    } catch (error) {
      console.error('Generation error:', error)
      toast.error('Image processing failed. Try again later.')
    } finally {
      setUIState({ isGeneratingPDF: false, processingProgress: 0 })
    }
  }, [photos, advancedSettings, setUIState, setGeneratedPdfUrl, apiKey])

  const handleDownload = useCallback(() => {
    if (generatedPdfUrl) {
      const a = document.createElement('a')
      a.href = generatedPdfUrl
      a.download = 'passport-photos.pdf'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
  }, [generatedPdfUrl])

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Header */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(250,247,242,0.92)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border)'
      }}>
        <div style={{
          maxWidth: '1000px',
          margin: '0 auto',
          padding: '0 24px',
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '34px',
              height: '34px',
              background: 'var(--accent)',
              borderRadius: '9px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Camera style={{ width: '18px', height: '18px', color: 'white' }} />
            </div>
            <span style={{
              fontFamily: 'var(--font-playfair), serif',
              fontSize: '1.2rem',
              color: 'var(--text-dark)',
              letterSpacing: '-0.02em'
            }}>
              Passport <span style={{ color: 'var(--accent)' }}>Photo</span> Pro
            </span>
          </div>
          <span style={{
            fontSize: '0.7rem',
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            background: 'var(--accent-light)',
            color: 'var(--accent)',
            border: '1px solid var(--accent-muted)',
            padding: '3px 10px',
            borderRadius: '999px'
          }}>
            Beta
          </span>
        </div>
      </header>

      {/* Beta Banner */}
      <div style={{
        background: 'linear-gradient(135deg, var(--accent) 0%, #e08040 100%)',
        color: 'white',
        padding: '8px 24px',
        fontSize: '0.8rem',
        fontWeight: 500,
        overflow: 'hidden',
        textAlign: 'center'
      }}>
        <div style={{ animation: 'marquee 20s linear infinite' }}>
          🚧 &nbsp; This site is currently in beta. If you encounter any issues, please use the feedback button to report them. Thank you for your patience!
        </div>
      </div>

      <main style={{
        position: 'relative',
        zIndex: 1,
        maxWidth: '760px',
        margin: '0 auto',
        padding: '48px 24px 80px'
      }}>
        {/* Hero */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <span style={{
            display: 'inline-block',
            fontSize: '0.75rem',
            fontWeight: 600,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'var(--accent)',
            marginBottom: '12px'
          }}>
            ✦ Professional Results at Home
          </span>
          <h1 style={{
            fontFamily: 'var(--font-playfair), serif',
            fontSize: 'clamp(2rem, 5vw, 3rem)',
            fontWeight: 800,
            color: 'var(--text-dark)',
            lineHeight: 1.15,
            letterSpacing: '-0.03em',
            marginBottom: '14px'
          }}>
            Create perfect <em style={{ fontStyle: 'italic', color: 'var(--accent)' }}>passport photos</em> in seconds
          </h1>
          <p style={{
            fontSize: '1rem',
            color: 'var(--text-light)',
            fontWeight: 300,
            maxWidth: '480px',
            margin: '0 auto',
            lineHeight: 1.7
          }}>
            Upload your photo, we'll remove the background, enhance it, and generate a print-ready sheet on A4.
          </p>
        </div>

        {/* API Key Card */}
        <div style={{
          background: 'var(--warm-white)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          padding: '28px',
          boxShadow: 'var(--shadow-md)',
          marginBottom: '16px'
        }}>
          <div style={{
            fontSize: '0.75rem',
            fontWeight: 600,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--text-light)',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Key style={{ width: '13px', height: '13px', color: 'var(--accent)' }} />
            Remove.bg API Key
            <div style={{ flex: 1, height: '1px', background: 'var(--muted)' }}></div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <Input
                type={showApiKey ? 'text' : 'password'}
                placeholder="Paste your remove.bg API key here…"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 44px 11px 14px',
                  border: '1.5px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--cream)',
                  fontSize: '0.9rem',
                  color: 'var(--text-dark)'
                }}
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowApiKey(!showApiKey)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-light)',
                  padding: 0
                }}
              >
                {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </Button>
            </div>
          </div>
          
          <p style={{
            fontSize: '0.75rem',
            color: 'var(--text-light)',
            marginTop: '8px'
          }}>
            Your key is sent directly to the server for this request and never stored. &nbsp;
            <a 
              href="https://www.remove.bg/api" 
              target="_blank" 
              rel="noopener"
              style={{ color: 'var(--accent)', textDecoration: 'none' }}
            >
              Get a free API key →
            </a>
          </p>
        </div>

        {/* Upload Card */}
        <div style={{
          background: 'var(--warm-white)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius)',
          padding: '28px',
          boxShadow: 'var(--shadow-md)',
          marginBottom: '16px'
        }}>
          <div style={{
            fontSize: '0.75rem',
            fontWeight: 600,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            color: 'var(--text-light)',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <ImageIcon style={{ width: '13px', height: '13px', color: 'var(--accent)' }} />
            Upload Photos
            <div style={{ flex: 1, height: '1px', background: 'var(--muted)' }}></div>
          </div>

          <PhotoUploader />

          {/* Advanced Options */}
          <div style={{ marginTop: '20px' }}>
            <Button
              variant="ghost"
              onClick={() => setShowAdvanced(!showAdvanced)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                fontSize: '0.82rem',
                color: 'var(--text-light)',
                cursor: 'pointer',
                border: 'none',
                background: 'none',
                margin: '0 auto',
                transition: 'color 0.2s'
              }}
            >
              Advanced options
              <ChevronDown 
                style={{ 
                  width: '14px', 
                  height: '14px',
                  transform: showAdvanced ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.3s'
                }} 
              />
            </Button>
            
            {showAdvanced && (
              <div style={{
                background: 'var(--cream)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                padding: '20px',
                marginTop: '12px'
              }}>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '12px'
                }}>
                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: 'var(--text-mid)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      marginBottom: '6px'
                    }}>
                      Width (px)
                    </label>
                    <Input
                      type="number"
                      value={advancedSettings.width}
                      onChange={(e) => updateAdvancedSettings({ width: parseInt(e.target.value) || 390 })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        border: '1.5px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--warm-white)',
                        fontSize: '0.9rem',
                        color: 'var(--text-dark)'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: 'var(--text-mid)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      marginBottom: '6px'
                    }}>
                      Height (px)
                    </label>
                    <Input
                      type="number"
                      value={advancedSettings.height}
                      onChange={(e) => updateAdvancedSettings({ height: parseInt(e.target.value) || 480 })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        border: '1.5px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--warm-white)',
                        fontSize: '0.9rem',
                        color: 'var(--text-dark)'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: 'var(--text-mid)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      marginBottom: '6px'
                    }}>
                      Spacing (px)
                    </label>
                    <Input
                      type="number"
                      value={advancedSettings.spacing}
                      onChange={(e) => updateAdvancedSettings({ spacing: parseInt(e.target.value) || 10 })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        border: '1.5px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--warm-white)',
                        fontSize: '0.9rem',
                        color: 'var(--text-dark)'
                      }}
                    />
                  </div>
                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      color: 'var(--text-mid)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      marginBottom: '6px'
                    }}>
                      Border (px)
                    </label>
                    <Input
                      type="number"
                      value={advancedSettings.border}
                      onChange={(e) => updateAdvancedSettings({ border: parseInt(e.target.value) || 2 })}
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        border: '1.5px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--warm-white)',
                        fontSize: '0.9rem',
                        color: 'var(--text-dark)'
                      }}
                    />
                  </div>
                </div>

                {/* Background Color Selector */}
                <div style={{ marginTop: '16px' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    color: 'var(--text-mid)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    marginBottom: '8px'
                  }}>
                    Background Color
                  </label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                      { name: 'White', value: '255,255,255', hex: '#FFFFFF' },
                      { name: 'Light Blue', value: '173,216,230', hex: '#ADD8E6' },
                      { name: 'Light Gray', value: '211,211,211', hex: '#D3D3D3' },
                      { name: 'Cream', value: '255,253,208', hex: '#FFFDD0' },
                      { name: 'Light Pink', value: '255,182,193', hex: '#FFB6C1' },
                      { name: 'Light Green', value: '144,238,144', hex: '#90EE90' },
                    ].map((color) => {
                      const isSelected = advancedSettings.backgroundColor === color.value
                      return (
                        <button
                          key={color.value}
                          onClick={() => updateAdvancedSettings({ backgroundColor: color.value })}
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: 'var(--radius-sm)',
                            border: isSelected ? '3px solid var(--accent)' : '2px solid var(--border)',
                            background: color.hex,
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                            boxShadow: isSelected ? '0 0 0 2px var(--accent-light)' : 'none',
                            position: 'relative'
                          }}
                          title={color.name}
                        >
                          {isSelected && (
                            <div style={{
                              position: 'absolute',
                              inset: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: color.value === '255,255,255' ? 'var(--accent)' : 'white',
                              fontSize: '1.2rem',
                              fontWeight: 'bold'
                            }}>
                              ✓
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                  <p style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-light)',
                    marginTop: '8px'
                  }}>
                    Selected: {advancedSettings.backgroundColor === '255,255,255' ? 'White' : 
                              advancedSettings.backgroundColor === '173,216,230' ? 'Light Blue' :
                              advancedSettings.backgroundColor === '211,211,211' ? 'Light Gray' :
                              advancedSettings.backgroundColor === '255,253,208' ? 'Cream' :
                              advancedSettings.backgroundColor === '255,182,193' ? 'Light Pink' :
                              advancedSettings.backgroundColor === '144,238,144' ? 'Light Green' : 'Custom'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div style={{
            display: 'flex',
            gap: '12px',
            marginTop: '24px',
            flexWrap: 'wrap'
          }}>
            <Button
              onClick={handleGenerateSheet}
              disabled={photos.length === 0 || ui.isGeneratingPDF || !apiKey.trim()}
              style={{
                flex: 1,
                padding: '14px 28px',
                background: 'var(--accent)',
                color: 'white',
                fontSize: '0.95rem',
                fontWeight: 600,
                border: 'none',
                borderRadius: 'var(--radius-sm)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px rgba(200,119,58,0.3)',
                transition: 'all 0.25s',
                opacity: (photos.length === 0 || ui.isGeneratingPDF || !apiKey.trim()) ? 0.55 : 1
              }}
            >
              {ui.isGeneratingPDF ? (
                <>
                  <Loader2 style={{ width: '16px', height: '16px' }} className="animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle style={{ width: '16px', height: '16px' }} />
                  Generate Sheet
                </>
              )}
            </Button>

            {generatedPdfUrl && (
              <Button
                onClick={handleDownload}
                style={{
                  flex: 1,
                  padding: '14px 28px',
                  background: 'var(--green-light)',
                  color: 'var(--green)',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  border: '1.5px solid #b3dcc4',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.25s'
                }}
              >
                <Download style={{ width: '16px', height: '16px' }} />
                Download PDF
              </Button>
            )}
          </div>

          {/* Loading */}
          {ui.isGeneratingPDF && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              fontSize: '0.9rem',
              color: 'var(--accent)',
              fontWeight: 500,
              marginTop: '16px'
            }}>
              <div style={{
                width: '18px',
                height: '18px',
                border: '2px solid var(--accent-muted)',
                borderTopColor: 'var(--accent)',
                borderRadius: '50%',
                flexShrink: 0
              }} className="animate-spin" />
              Processing images — this may take a moment…
            </div>
          )}

          {/* PDF Preview */}
          {generatedPdfUrl && (
            <embed
              src={generatedPdfUrl}
              type="application/pdf"
              style={{
                width: '100%',
                height: '520px',
                marginTop: '20px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)'
              }}
            />
          )}
        </div>
      </main>

      {/* Feedback Button */}
      <Button
        onClick={() => setUIState({ showFeedback: true })}
        style={{
          position: 'fixed',
          bottom: '24px',
          left: '24px',
          background: 'var(--accent)',
          color: 'white',
          border: 'none',
          borderRadius: '50%',
          width: '52px',
          height: '52px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(200,119,58,0.4)',
          transition: 'all 0.25s',
          zIndex: 50
        }}
      >
        <MessageSquare style={{ width: '20px', height: '20px' }} />
      </Button>

      {/* Modals */}
      <ImageCropper />
      <FeedbackForm />
    </div>
  )
}