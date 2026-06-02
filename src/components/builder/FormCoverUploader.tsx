'use client'

import React, { useState, useRef, DragEvent } from 'react'
import { uploadImageToWalrus } from '@/lib/walrus'
import { IBM_Plex_Mono, Inter } from 'next/font/google'

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
})

interface FormCoverUploaderProps {
  coverImageBlobId?: string
  coverPreviewUrl?: string
  logoImageBlobId?: string
  logoPreviewUrl?: string
  onCoverUploaded: (blobId: string, previewUrl: string) => void
  onLogoUploaded: (blobId: string, previewUrl: string) => void
  onCoverRemoved: () => void
  onLogoRemoved: () => void
}

export default function FormCoverUploader({
  coverImageBlobId,
  coverPreviewUrl,
  logoImageBlobId,
  logoPreviewUrl,
  onCoverUploaded,
  onLogoUploaded,
  onCoverRemoved,
  onLogoRemoved,
}: FormCoverUploaderProps) {
  // State
  const [isCoverUploading, setIsCoverUploading] = useState(false)
  const [isLogoUploading, setIsLogoUploading] = useState(false)
  const [coverProgress, setCoverProgress] = useState(0)
  const [logoProgress, setLogoProgress] = useState(0)
  const [coverError, setCoverError] = useState<string | null>(null)
  const [logoError, setLogoError] = useState<string | null>(null)
  const [coverDragOver, setCoverDragOver] = useState(false)
  const [logoDragOver, setLogoDragOver] = useState(false)

  // Refs
  const coverInputRef = useRef<HTMLInputElement>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)

  // Handlers Cover
  const handleCoverClick = () => {
    if (!isCoverUploading) {
      coverInputRef.current?.click()
    }
  }

  const handleCoverDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!isCoverUploading) {
      setCoverDragOver(true)
    }
  }

  const handleCoverDragLeave = () => {
    setCoverDragOver(false)
  }

  const handleCoverDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setCoverDragOver(false)
    if (isCoverUploading) return
    const file = e.dataTransfer.files[0]
    if (!file) return
    await uploadCoverImage(file)
  }

  const handleCoverFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    await uploadCoverImage(file)
    // Clear selection
    e.target.value = ''
  }

  const uploadCoverImage = async (file: File) => {
    try {
      setCoverError(null)
      setIsCoverUploading(true)
      const { blobId, previewUrl } = await uploadImageToWalrus(file, (pct) => {
        setCoverProgress(pct)
      })
      onCoverUploaded(blobId, previewUrl)
    } catch (err: any) {
      console.error(err)
      setCoverError(err.message || 'Cover upload failed')
    } finally {
      setIsCoverUploading(false)
      setCoverProgress(0)
    }
  }

  // Handlers Logo
  const handleLogoClick = (e: React.MouseEvent) => {
    e.stopPropagation() // prevent cover trigger
    if (!isLogoUploading) {
      logoInputRef.current?.click()
    }
  }

  const handleLogoDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (!isLogoUploading) {
      setLogoDragOver(true)
    }
  }

  const handleLogoDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setLogoDragOver(false)
  }

  const handleLogoDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setLogoDragOver(false)
    if (isLogoUploading) return
    const file = e.dataTransfer.files[0]
    if (!file) return
    await uploadLogoImage(file)
  }

  const handleLogoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    await uploadLogoImage(file)
    e.target.value = ''
  }

  const uploadLogoImage = async (file: File) => {
    try {
      setLogoError(null)
      setIsLogoUploading(true)
      const { blobId, previewUrl } = await uploadImageToWalrus(file, (pct) => {
        setLogoProgress(pct)
      })
      onLogoUploaded(blobId, previewUrl)
    } catch (err: any) {
      console.error(err)
      setLogoError(err.message || 'Logo upload failed')
    } finally {
      setIsLogoUploading(false)
      setLogoProgress(0)
    }
  }

  const handleCoverRemoveClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onCoverRemoved()
  }

  const handleLogoRemoveClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    onLogoRemoved()
  }

  return (
    <div style={{ position: 'relative', marginBottom: '4px' }}>
      {/* COVER IMAGE SECTION */}
      <div
        onDragOver={handleCoverDragOver}
        onDragLeave={handleCoverDragLeave}
        onDrop={handleCoverDrop}
        onClick={handleCoverClick}
        style={{
          width: '100%',
          height: '160px',
          borderRadius: '20px 20px 0 0',
          position: 'relative',
          overflow: 'hidden',
          cursor: 'pointer',
        }}
      >
        {coverPreviewUrl ? (
          <div className="w-full h-full relative group">
            <img
              src={coverPreviewUrl}
              alt="Form Cover"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
            {/* Dark overlay on hover */}
            <div
              className="absolute inset-0 bg-transparent group-hover:bg-black/60 transition-all duration-200 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100"
              style={{ position: 'absolute', inset: 0 }}
            >
              <button
                type="button"
                onClick={handleCoverClick}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(255,255,255,0.25)',
                  borderRadius: '9999px',
                  color: '#FFFFFF',
                  padding: '8px 16px',
                  cursor: 'pointer',
                  fontSize: '10px',
                  letterSpacing: '0.06em',
                }}
                className={`${ibmPlexMono.className} font-bold uppercase transition-all hover:bg-white/25`}
              >
                ↑ Change Cover
              </button>
              <button
                type="button"
                onClick={handleCoverRemoveClick}
                style={{
                  background: 'rgba(239,68,68,0.15)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  borderRadius: '9999px',
                  color: 'rgba(239,68,68,0.9)',
                  padding: '8px 16px',
                  cursor: 'pointer',
                  fontSize: '10px',
                  letterSpacing: '0.06em',
                }}
                className={`${ibmPlexMono.className} font-bold uppercase transition-all hover:bg-red-500/25`}
              >
                ✕ Remove
              </button>
            </div>

            {/* UPLOADING STATE overlay */}
            {isCoverUploading && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(0,0,0,0.7)',
                  backdropFilter: 'blur(4px)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: '200px',
                    height: '3px',
                    background: 'rgba(255,255,255,0.1)',
                    borderRadius: '9999px',
                    marginBottom: '10px',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${coverProgress}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, rgba(120,40,200,0.9), rgba(0,180,160,0.9))',
                      borderRadius: '9999px',
                      transition: 'width 200ms ease',
                    }}
                  />
                </div>
                <span
                  style={{ color: 'rgba(255,255,255,0.6)', fontSize: '10px', letterSpacing: '0.06em' }}
                  className={`${ibmPlexMono.className} font-bold uppercase`}
                >
                  Uploading to Walrus...
                </span>
              </div>
            )}
          </div>
        ) : (
          /* DROPZONE empty state */
          <div
            style={{
              background: coverDragOver ? 'rgba(120,40,200,0.08)' : 'rgba(255,255,255,0.02)',
              border: coverDragOver ? '1px dashed rgba(120,40,200,0.5)' : '1px dashed rgba(255,255,255,0.08)',
              width: '100%',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 200ms ease',
            }}
          >
            {coverDragOver ? (
              <span
                style={{ color: 'rgba(120,40,200,0.9)', fontSize: '14px' }}
                className={`${inter.className} font-semibold`}
              >
                Drop to upload ↓
              </span>
            ) : (
              <>
                <span style={{ fontSize: '28px', opacity: 0.25, marginBottom: '10px' }}>🖼</span>
                <span
                  style={{ color: 'rgba(255,255,255,0.35)', fontSize: '13px' }}
                  className={inter.className}
                >
                  Add a cover image
                </span>
                <span
                  style={{ color: 'rgba(255,255,255,0.18)', fontSize: '10px', marginTop: '4px', letterSpacing: '0.06em' }}
                  className={ibmPlexMono.className}
                >
                  PNG, JPG, WEBP · Max 5MB · Stored on Walrus
                </span>
              </>
            )}

            {coverError && (
              <span
                style={{ color: 'rgba(239,68,68,0.7)', fontSize: '10px', marginTop: '8px' }}
                className={ibmPlexMono.className}
              >
                ⚠ {coverError}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Hidden file input for cover */}
      <input
        ref={coverInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        style={{ display: 'none' }}
        onChange={handleCoverFileSelect}
      />

      {/* LOGO / AVATAR SECTION */}
      <div
        style={{
          position: 'absolute',
          bottom: '-28px',
          left: '28px',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div
          onDragOver={handleLogoDragOver}
          onDragLeave={handleLogoDragLeave}
          onDrop={handleLogoDrop}
          onClick={handleLogoClick}
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            border: logoPreviewUrl ? '3px solid #000000' : '2px dashed rgba(255,255,255,0.1)',
            overflow: 'hidden',
            position: 'relative',
            cursor: 'pointer',
            background: logoDragOver ? 'rgba(120,40,200,0.1)' : 'rgba(255,255,255,0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 200ms ease',
          }}
        >
          {logoPreviewUrl ? (
            <div className="w-full h-full relative group">
              <img
                src={logoPreviewUrl}
                alt="Form Logo"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              {/* Hover overlay */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(0,0,0,0.6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                  color: '#FFFFFF',
                  opacity: 0,
                  transition: 'opacity 200ms ease',
                }}
                className="group-hover:opacity-100"
              >
                ✎
              </div>
            </div>
          ) : (
            <span style={{ fontSize: '22px', color: 'rgba(255,255,255,0.2)' }}>+</span>
          )}

          {/* Logo uploading state */}
          {isLogoUploading && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0,0,0,0.7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: '18px',
                  height: '18px',
                  border: '2px solid rgba(255,255,255,0.2)',
                  borderTop: '2px solid rgba(120,40,200,0.9)',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                }}
              />
            </div>
          )}
        </div>

        {/* Logo label */}
        <span
          style={{ fontSize: '9px', color: 'rgba(255,255,255,0.2)', marginTop: '6px', letterSpacing: '0.06em', textAlign: 'center' }}
          className={`${ibmPlexMono.className} font-bold`}
        >
          LOGO
        </span>

        {/* Remove logo button if exists */}
        {logoPreviewUrl && !isLogoUploading && (
          <button
            type="button"
            onClick={handleLogoRemoveClick}
            style={{
              position: 'absolute',
              top: '-4px',
              right: '-4px',
              background: '#EF4444',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '50%',
              width: '16px',
              height: '16px',
              fontSize: '10px',
              lineHeight: '16px',
              textAlign: 'center',
              cursor: 'pointer',
              fontWeight: 'bold',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 15,
            }}
          >
            ×
          </button>
        )}

        {/* Logo error */}
        {logoError && (
          <span
            style={{
              color: 'rgba(239,68,68,0.6)',
              fontSize: '9px',
              position: 'absolute',
              bottom: '-16px',
              whiteSpace: 'nowrap',
            }}
            className={ibmPlexMono.className}
          >
            ⚠ {logoError}
          </span>
        )}
      </div>

      {/* Hidden file input for logo */}
      <input
        ref={logoInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: 'none' }}
        onChange={handleLogoFileSelect}
      />

      {/* Basic Keyframe Spinner Styles */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
