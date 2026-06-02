'use client'

import React, { useState, useRef, DragEvent } from 'react'
import { uploadPDFToWalrus, getWalrusBlobURL } from '@/lib/walrus'
import { FormField } from '@/lib/types'
import { IBM_Plex_Mono, Inter } from 'next/font/google'

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
})

interface PDFUploadFieldProps {
  field: FormField
  value: { blobId?: string; fileName?: string; fileSize?: number } | null
  onChange: (value: { blobId: string; fileName: string; fileSize: number } | null) => void
  disabled?: boolean
}

export default function PDFUploadField({
  field,
  value,
  onChange,
  disabled,
}: PDFUploadFieldProps) {
  // State
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)
  const [localFile, setLocalFile] = useState<File | null>(null)

  // Ref
  const fileInputRef = useRef<HTMLInputElement>(null)

  const maxMB = field.maxFileSizeMB || 10

  // Format bytes helper
  function formatBytes(bytes: number): string {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  // File drop/selection handlers
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!disabled && !isUploading) {
      setIsDragOver(true)
    }
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragOver(false)
    if (disabled || isUploading) return
    const file = e.dataTransfer.files[0]
    if (!file) return
    await uploadFile(file)
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    await uploadFile(file)
    e.target.value = ''
  }

  const handleZoneClick = () => {
    if (!disabled && !isUploading) {
      fileInputRef.current?.click()
    }
  }

  const uploadFile = async (file: File) => {
    try {
      setError(null)
      setIsUploading(true)
      setLocalFile(file)

      // Validate PDF
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        throw new Error('File must be a PDF')
      }

      // Validate size
      if (file.size > maxMB * 1024 * 1024) {
        throw new Error(`File must be under ${maxMB}MB`)
      }

      const result = await uploadPDFToWalrus(file, (pct) => {
        setProgress(pct)
      })

      onChange({
        blobId: result.blobId,
        fileName: result.fileName,
        fileSize: result.fileSize,
      })
    } catch (err: any) {
      setError(err.message || 'PDF upload failed')
      setLocalFile(null)
    } finally {
      setIsUploading(false)
      setProgress(0)
    }
  }

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation()
    onChange(null)
    setLocalFile(null)
  }

  const handleReplaceClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    fileInputRef.current?.click()
  }

  return (
    <div style={{ width: '100%' }}>
      {/* 1. UPLOADING STATE */}
      {isUploading ? (
        <div
          style={{
            background: 'rgba(255,255,255,0.02)',
            border: '1px dashed rgba(255,255,255,0.1)',
            borderRadius: '14px',
            padding: '32px 24px',
            textAlign: 'center',
            position: 'relative',
          }}
        >
          {/* Animated PDF icon with spinning border */}
          <div
            style={{
              width: '40px',
              height: '40px',
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.15)',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
              fontSize: '20px',
              position: 'relative',
            }}
          >
            📄
            {/* Outer ring rotating */}
            <div
              style={{
                position: 'absolute',
                inset: '-4px',
                borderRadius: '14px',
                border: '2px solid transparent',
                borderTop: '2px solid rgba(239,68,68,0.7)',
                animation: 'spin-pdf 1s linear infinite',
              }}
            />
          </div>

          <p
            style={{ color: 'rgba(255,255,255,0.4)', marginTop: '12px', fontSize: '13px' }}
            className={inter.className}
          >
            Uploading to Walrus...
          </p>

          <div
            style={{
              width: '180px',
              height: '2px',
              margin: '10px auto 0',
              background: 'rgba(255,255,255,0.06)',
              borderRadius: '9999px',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${progress}%`,
                height: '100%',
                background: 'linear-gradient(90deg, rgba(239,68,68,0.8), rgba(120,40,200,0.8))',
                transition: 'width 200ms ease',
              }}
            />
          </div>
          <span
            style={{ color: 'rgba(255,255,255,0.3)', marginTop: '6px', fontSize: '10px', display: 'block' }}
            className={ibmPlexMono.className}
          >
            {progress}%
          </span>
        </div>
      ) : value?.blobId ? (
        /* 2. FILE UPLOADED STATE */
        <div
          style={{
            background: 'rgba(239,68,68,0.05)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: '14px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          {/* PDF icon box left */}
          <div
            style={{
              width: '44px',
              height: '44px',
              flexShrink: 0,
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span
              style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(239,68,68,0.9)' }}
              className={ibmPlexMono.className}
            >
              PDF
            </span>
          </div>

          {/* File info middle */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <p
              style={{ fontWeight: 600, color: '#FFFFFF', fontSize: '14px', maxWidth: '200px' }}
              className={`${inter.className} truncate`}
              title={value.fileName || 'document.pdf'}
            >
              {value.fileName || 'document.pdf'}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '3px', flexWrap: 'wrap' }}>
              <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '10px' }} className={ibmPlexMono.className}>
                {value.fileSize ? formatBytes(value.fileSize) : '0 B'}
              </span>
              <span
                style={{
                  border: '1px solid rgba(0,180,160,0.2)',
                  background: 'rgba(0,180,160,0.05)',
                  color: 'rgba(0,200,170,0.7)',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  fontSize: '9px',
                  letterSpacing: '0.06em',
                }}
                className={`${ibmPlexMono.className} font-bold`}
              >
                STORED ON WALRUS
              </span>
              <span style={{ color: 'rgba(255,255,255,0.15)', fontSize: '9px' }} className={ibmPlexMono.className}>
                #{value.blobId.slice(0, 8)}...
              </span>
            </div>
          </div>

          {/* Actions right */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <a
              href={getWalrusBlobURL(value.blobId)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                border: '1px solid rgba(255,255,255,0.1)',
                color: 'rgba(255,255,255,0.3)',
                padding: '5px 10px',
                borderRadius: '9999px',
                fontSize: '9px',
                textDecoration: 'none',
              }}
              className={`${ibmPlexMono.className} font-bold uppercase transition-colors hover:color-white hover:border-white/20`}
            >
              VIEW ↗
            </a>
            <button
              type="button"
              onClick={handleReplaceClick}
              style={{
                background: 'transparent',
                border: '1px solid rgba(239,68,68,0.15)',
                color: 'rgba(239,68,68,0.5)',
                padding: '5px 10px',
                borderRadius: '9999px',
                fontSize: '9px',
                cursor: 'pointer',
              }}
              className={`${ibmPlexMono.className} font-bold uppercase transition-colors hover:text-red-400 hover:border-red-400/30`}
            >
              REPLACE
            </button>
            <button
              type="button"
              onClick={handleRemove}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'rgba(255,255,255,0.2)',
                fontSize: '16px',
                cursor: 'pointer',
                padding: '4px',
              }}
              className="hover:text-red-400 transition-colors"
            >
              ×
            </button>
          </div>
        </div>
      ) : (
        /* 3. DROPZONE EMPTY STATE */
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleZoneClick}
          style={{
            background: isDragOver ? 'rgba(239,68,68,0.06)' : 'rgba(255,255,255,0.02)',
            border: isDragOver ? '1px dashed rgba(239,68,68,0.4)' : '1px dashed rgba(255,255,255,0.1)',
            borderRadius: '14px',
            padding: '32px 24px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 200ms ease',
          }}
        >
          {isDragOver ? (
            <span
              style={{ color: 'rgba(239,68,68,0.8)', fontSize: '14px' }}
              className={`${inter.className} font-semibold`}
            >
              Drop PDF to upload ↓
            </span>
          ) : (
            <>
              {/* PDF Icon */}
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  background: 'rgba(239,68,68,0.08)',
                  border: '1px solid rgba(239,68,68,0.15)',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px',
                  fontSize: '20px',
                }}
              >
                📄
              </div>
              <p
                style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px' }}
                className={inter.className}
              >
                Drop your PDF here
              </p>
              <p
                style={{ color: 'rgba(255,255,255,0.2)', fontSize: '10px', marginTop: '6px', letterSpacing: '0.06em' }}
                className={ibmPlexMono.className}
              >
                PDF files only · Max {maxMB}MB
                <br />
                Stored permanently on Walrus
              </p>
              <button
                type="button"
                style={{
                  marginTop: '14px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '9999px',
                  color: 'rgba(255,255,255,0.4)',
                  padding: '7px 18px',
                  fontSize: '10px',
                  letterSpacing: '0.06em',
                  cursor: 'pointer',
                }}
                className={`${ibmPlexMono.className} font-bold uppercase transition-colors hover:text-white hover:bg-white/[0.08]`}
              >
                Browse Files
              </button>
            </>
          )}
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf"
        style={{ display: 'none' }}
        onChange={handleFileSelect}
      />

      {/* Error state */}
      {error && (
        <div
          style={{
            color: 'rgba(239,68,68,0.7)',
            fontSize: '10px',
            marginTop: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
          className={ibmPlexMono.className}
        >
          <span>⚠</span> {error}
        </div>
      )}

      {/* Keyframe spinner definition */}
      <style>{`
        @keyframes spin-pdf {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
