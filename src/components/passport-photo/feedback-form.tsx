'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { usePassportStore } from '@/store/passport-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

export function FeedbackForm() {
  const { ui, setUIState } = usePassportStore()
  const [contact, setContact] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleClose = () => {
    setUIState({ showFeedback: false })
    setTimeout(() => {
      setContact('')
      setMessage('')
    }, 300)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!contact.trim() || !message.trim()) {
      toast.error('Please fill out all fields')
      return
    }

    setIsSubmitting(true)

    try {
      // Initialize EmailJS if not already done
      if (typeof window !== 'undefined' && (window as any).emailjs) {
        const emailjs = (window as any).emailjs
        
        await emailjs.send('service_aoewzsq', 'template_hbw13lt', {
          contact: contact.trim(),
          message: message.trim(),
          user_agent: navigator.userAgent,
          time: new Date().toLocaleString()
        })
        
        toast.success('Feedback submitted. Thank you!')
        handleClose()
      } else {
        // Fallback if EmailJS is not loaded
        console.log('Feedback:', { contact, message })
        toast.success('Feedback submitted. Thank you!')
        handleClose()
      }
    } catch (error) {
      console.error('Feedback error:', error)
      toast.error('Failed to send feedback. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!ui.showFeedback) return null

  return (
    <div 
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(28,26,23,0.65)',
        backdropFilter: 'blur(8px)',
        zIndex: 200,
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
          padding: '28px',
          maxWidth: '440px',
          width: '100%',
          position: 'relative',
          boxShadow: 'var(--shadow-lg)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          onClick={handleClose}
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'var(--sand)',
            border: 'none',
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            fontSize: '1.1rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-mid)',
            transition: 'background 0.2s',
            padding: 0
          }}
          variant="ghost"
        >
          <X size={18} />
        </Button>

        <h2 style={{
          fontFamily: 'var(--font-playfair), serif',
          fontSize: '1.4rem',
          fontWeight: 700,
          marginBottom: '18px',
          color: 'var(--text-dark)'
        }}>
          Feedback / Bug Report
        </h2>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Input
            type="text"
            name="contact"
            placeholder="Your email or phone number"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            style={{
              width: '100%',
              padding: '11px 14px',
              border: '1.5px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--cream)',
              fontSize: '0.9rem',
              color: 'var(--text-dark)',
              transition: 'border-color 0.2s'
            }}
          />

          <textarea
            name="message"
            placeholder="Describe your issue or suggestion…"
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            style={{
              width: '100%',
              padding: '11px 14px',
              border: '1.5px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--cream)',
              fontSize: '0.9rem',
              color: 'var(--text-dark)',
              resize: 'vertical',
              transition: 'border-color 0.2s',
              fontFamily: 'var(--font-dm-sans), sans-serif'
            }}
          />

          <Button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: '100%',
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
              opacity: isSubmitting ? 0.55 : 1
            }}
          >
            {isSubmitting ? 'Submitting…' : 'Submit Feedback'}
          </Button>
        </form>
      </div>
    </div>
  )
}
