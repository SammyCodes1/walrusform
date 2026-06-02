'use client'

import { useState, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import { FormField } from '@/lib/types'
import { uploadFileToWalrus, getWalrusBlobURL } from '@/lib/walrus'

interface FieldProps {
  field: FormField
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export default function FileUploadField({ field, value = '', onChange, disabled }: FieldProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [fileMeta, setFileMeta] = useState<{ name: string; size: number } | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const isImage = field.type === 'screenshot'

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
  }

  useEffect(() => {
    if (value) {
      if (isImage) {
        setPreviewUrl(getWalrusBlobURL(value))
      }
    }
  }, [value, isImage])

  const onDrop = async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0]
    if (!file) return

    setFileMeta({ name: file.name, size: file.size })
    setUploadError(null)

    if (isImage) {
      const localUrl = URL.createObjectURL(file)
      setPreviewUrl(localUrl)
    }

    try {
      setIsUploading(true)
      setProgress(0)
      const blobId = await uploadFileToWalrus(file, (pct) => {
        setProgress(pct)
      })
      onChange(blobId)
    } catch (err: any) {
      console.error('Failed to upload file to Walrus:', err)
      setUploadError(err.message || 'Failed to upload to Walrus')
    } finally {
      setIsUploading(false)
    }
  }

  const accept: Record<string, string[]> = isImage
    ? { 'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'] }
    : { 'video/*': ['.mp4', '.mov', '.webm'] }

  const maxFileSizeMB = field.maxFileSizeMB || 10
  const maxSizeBytes = maxFileSizeMB * 1024 * 1024

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxFiles: 1,
    maxSize: maxSizeBytes,
    disabled: disabled || isUploading,
  })

  return (
    <div className="w-full flex flex-col gap-3">
      <div
        {...getRootProps()}
        className={`w-full p-6 border-2 border-dashed rounded-lg transition-all text-center cursor-pointer ${
          isDragActive
            ? 'border-purple-500 bg-purple-950/20'
            : 'border-zinc-800 bg-zinc-950 hover:bg-zinc-900/60'
        } ${(disabled || isUploading) ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center justify-center gap-2">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-8 h-8 text-zinc-400"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75z"
            />
          </svg>
          <p className="text-sm text-zinc-300">
            {isDragActive
              ? 'Drop your file here...'
              : `Drag & drop a ${isImage ? 'screenshot' : 'video'}, or click to select`}
          </p>
          <span className="text-xs text-zinc-500">
            Max size: {maxFileSizeMB}MB. Allowed: {isImage ? 'PNG, JPG, GIF, WEBP' : 'MP4, MOV, WEBM'}
          </span>
        </div>
      </div>

      {isUploading && (
        <div className="w-full bg-zinc-950 border border-zinc-800 rounded-lg p-3 flex flex-col gap-2">
          <div className="flex justify-between text-xs font-semibold text-zinc-400">
            <span>Uploading to Walrus Storage Node...</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {uploadError && (
        <div className="text-xs text-red-500 font-semibold bg-red-950/20 border border-red-900/40 rounded-lg p-3">
          Error: {uploadError}
        </div>
      )}

      {fileMeta && (
        <div className="w-full flex items-center justify-between p-3 bg-zinc-900/60 border border-zinc-800 rounded-lg">
          <div className="flex items-center gap-3 min-w-0">
            {isImage && previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Upload preview"
                className="w-12 h-12 rounded object-cover border border-zinc-800 shrink-0"
              />
            )}
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-medium text-white truncate max-w-[200px]">
                {fileMeta.name}
              </span>
              <span className="text-xs text-zinc-500">{formatBytes(fileMeta.size)}</span>
            </div>
          </div>
          {value && (
            <span className="flex items-center gap-1.5 text-xs font-medium text-green-400 bg-green-950/30 border border-green-900/40 px-2 py-1 rounded-md shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
              </svg>
              Uploaded
            </span>
          )}
        </div>
      )}

      {value && !fileMeta && (
        <div className="w-full flex items-center justify-between p-3 bg-zinc-900/40 border border-zinc-800 rounded-lg">
          <div className="flex items-center gap-3 min-w-0">
            {isImage && previewUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Upload preview"
                className="w-12 h-12 rounded object-cover border border-zinc-800 shrink-0"
              />
            )}
            <div className="flex flex-col min-w-0">
              <span className="text-xs text-zinc-500">Walrus Blob ID</span>
              <span className="text-xs font-mono text-zinc-300 truncate max-w-[250px]">{value}</span>
            </div>
          </div>
          <span className="flex items-center gap-1.5 text-xs font-medium text-green-400 bg-green-950/30 border border-green-900/40 px-2 py-1 rounded-md shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
              <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
            </svg>
            Uploaded
          </span>
        </div>
      )}
    </div>
  )
}
