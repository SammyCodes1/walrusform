'use client'

import React, { useState, useEffect, Suspense } from 'react'
import { useParams, useSearchParams } from 'next/navigation'
import { v4 as uuidv4 } from 'uuid'
import { getFormFromRegistry, buildSubmitResponseTransaction, getSuiClient } from '@/lib/sui'
import { addSubmissionToIndex } from '@/lib/submissionIndex'
import {
  fetchFormSchema,
  fetchJSONFromWalrus,
  uploadSubmission,
  uploadJSONToWalrus,
  getWalrusBlobURL,
} from '@/lib/walrus'
import FieldRenderer from '@/components/fields/FieldRenderer'
import { FormSchema, FieldAnswer, Submission, SubmissionMeta, FormIndex } from '@/lib/types'
import { useCurrentAccount, useSignAndExecuteTransaction } from '@mysten/dapp-kit'
import WalletConnect from '@/components/shared/WalletConnect'

// Confetti Component using pure CSS keyframes
function Confetti() {
  const [active, setActive] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setActive(false), 8000) // stop confetti after 8s
    return () => clearTimeout(timer)
  }, [])

  if (!active) return null

  const pieces = Array.from({ length: 80 }, (_, i) => {
    const left = Math.random() * 100
    const delay = Math.random() * 3
    const duration = Math.random() * 3 + 2
    const size = Math.random() * 8 + 6
    const colors = ['#a855f7', '#3b82f6', '#14b8a6', '#f59e0b', '#ef4444', '#ec4899']
    const color = colors[Math.floor(Math.random() * colors.length)]

    return (
      <div
        key={i}
        className="absolute top-0 pointer-events-none rounded-sm opacity-90 animate-fall"
        style={{
          left: `${left}%`,
          animationDelay: `${delay}s`,
          animationDuration: `${duration}s`,
          width: `${size}px`,
          height: `${size}px`,
          backgroundColor: color,
        }}
      />
    )
  })

  return (
    <div className="fixed inset-0 overflow-hidden pointer-events-none z-[100]">
      {pieces}
    </div>
  )
}

// Skeleton Loader
function FormSkeleton() {
  return (
    <div className="max-w-2xl w-full mx-auto bg-zinc-950 border border-zinc-800 p-8 rounded-2xl flex flex-col gap-6 animate-pulse">
      <div className="flex flex-col gap-3">
        <div className="h-8 bg-zinc-850 rounded-lg w-2/3" />
        <div className="h-4 bg-zinc-850 rounded-lg w-full" />
        <div className="h-4 bg-zinc-850 rounded-lg w-5/6" />
      </div>
      <hr className="border-zinc-800" />
      <div className="flex flex-col gap-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="h-4 bg-zinc-850 rounded-lg w-1/4" />
            <div className="h-10 bg-zinc-850 rounded-lg w-full" />
          </div>
        ))}
      </div>
      <div className="h-12 bg-zinc-850 rounded-xl w-full mt-4" />
    </div>
  )
}


async function saveSubmissionToIndex(
  formId: string,
  submissionBlobId: string,
  submissionId: string,
  submittedAt: string
) {
  try {
    let index: any = {
      formId,
      schemaBlobId: '',
      submissionBlobIds: [],
      notes: [],
    }
    
    const existingIndex = localStorage.getItem(`index_${formId}`)
    if (existingIndex) {
      try {
        const parsed = JSON.parse(existingIndex)
        if (parsed && typeof parsed === 'object') {
          index = parsed
        }
      } catch {}
    }
    
    if (!Array.isArray(index.submissionBlobIds)) {
      index.submissionBlobIds = []
    }
    
    index.submissionBlobIds.push({
      submissionId,
      blobId: submissionBlobId,
      submittedAt,
      formId,
    })
    
    localStorage.setItem(`index_${formId}`, JSON.stringify(index))
    
    const newCount = index.submissionBlobIds.length
    localStorage.setItem(`count_${formId}`, String(newCount))
    
    localStorage.setItem(
      `submissions_${formId}`,
      JSON.stringify(index.submissionBlobIds)
    )
    
    console.log(`✅ Saved submission. Total count: ${newCount}`)
    
    try {
      window.dispatchEvent(new CustomEvent('wf:new_submission', {
        detail: { formId, count: newCount, submittedAt }
      }))
    } catch {}
    
    try {
      const bc = new BroadcastChannel('wf_submissions')
      bc.postMessage({ type: 'NEW_SUBMISSION', formId, count: newCount })
      setTimeout(() => bc.close(), 500)
    } catch {}
    
    return newCount
    
  } catch (err) {
    console.error('Failed to save submission to index:', err)
    return 0
  }
}

// Mock Demo Form Schema
const DEMO_SCHEMA: FormSchema = {
  id: 'demo',
  title: 'WalrusForm Demo Feedback Form',
  description: 'Try filling out and submitting this live demo! It showcases various field types including Star Ratings, Rich Text, and File Uploads. Responses are saved on Walrus and indexed locally.',
  createdBy: '0x0000000000000000000000000000000000000000000000000000000000000000',
  createdAt: new Date().toISOString(),
  isPublished: true,
  accentColor: '#6C63FF',
  submitButtonText: 'Submit to Walrus',
  successMessage: 'Congratulations! Your response was processed and permanently recorded on Walrus storage nodes.',
  schemaBlobId: 'demo-schema-blob-id',
  fields: [
    { id: 'name', type: 'short_text', label: 'Full Name', required: true, placeholder: 'Satoshi Nakamoto' },
    { id: 'email', type: 'email', label: 'Email Address', required: true, placeholder: 'satoshi@sui.io' },
    { id: 'rating', type: 'star_rating', label: 'How would you rate WalrusForm?', required: true, maxRating: 5 },
    { id: 'feedback', type: 'rich_text', label: 'Detailed Feedback', required: false, helpText: 'Write formatting using bold, italic, or lists!' },
    { id: 'screenshot', type: 'screenshot', label: 'Upload Screenshot (optional)', required: false, maxFileSizeMB: 5 },
    { id: 'confirm', type: 'confirm', label: 'I agree to store this submission permanently on Walrus', required: true }
  ]
}

export default function PublicFormPage() {
  const params = useParams()
  const searchParams = useSearchParams()

  const formId = params?.formId as string
  const blobIdFromUrl = searchParams?.get('blob')
  const idxFromUrl = searchParams?.get('idx')

  const currentAccount = useCurrentAccount()
  const submitterAddress = currentAccount?.address || null
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction()

  // State variables
  const [schema, setSchema] = useState<FormSchema | null>(null)
  const [registryInfo, setRegistryInfo] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submittedBlobId, setSubmittedBlobId] = useState<string | null>(null)
  const [copiedBlobId, setCopiedBlobId] = useState(false)

  const handleCopyBlobId = () => {
    if (!submittedBlobId) return
    navigator.clipboard.writeText(submittedBlobId)
    setCopiedBlobId(true)
    setTimeout(() => setCopiedBlobId(false), 2000)
  }

  // Initialize empty answers when schema is loaded
  useEffect(() => {
    if (!schema) return
    
    // Set document title
    if (schema.title) {
      document.title = `${schema.title} | WalrusForm`
    }

    const initialAnswers: Record<string, any> = {}
    schema.fields.forEach((field) => {
      if (field.type === 'checkbox') {
        initialAnswers[field.id] = []
      } else if (field.type === 'confirm') {
        initialAnswers[field.id] = false
      } else if (field.type === 'star_rating') {
        initialAnswers[field.id] = 0
      } else {
        initialAnswers[field.id] = ''
      }
    })
    setAnswers(initialAnswers)
  }, [schema])

  // Fetch form configuration on mount
  useEffect(() => {
    if (!formId) return

    async function loadForm() {
      setIsLoading(true)
      setError(null)

      if (formId === 'demo') {
        console.log('Loading DEMO form')
        setSchema(DEMO_SCHEMA)
        setIsLoading(false)
        return
      }
      
      console.log('Loading form:', formId)
      console.log('BlobId from URL:', blobIdFromUrl)
      
      try {
    
        // ══════════════════════════════════════════
        // STRATEGY 0: Use blobId from URL (works in
        // ANY browser — this is the primary strategy)
        // ══════════════════════════════════════════
        if (idxFromUrl) {
          localStorage.setItem(`wf_index_ptr_${formId}`, idxFromUrl)
          console.log('Index pointer saved from URL:', idxFromUrl)
        }

        if (blobIdFromUrl && blobIdFromUrl.length > 10) {
          console.log('Fetching from URL blob param:', blobIdFromUrl)
          
          try {
            const schema = await fetchFormSchema(blobIdFromUrl)
            
            if (schema && (schema.title || schema.fields)) {
              // Normalize schema
              schema.id = schema.id || formId
              schema.schemaBlobId = schema.schemaBlobId || blobIdFromUrl
              
              // Cache it locally for faster future loads
              try {
                localStorage.setItem(
                  `wf_cached_schema_${formId}`,
                  JSON.stringify({
                    schema,
                    cachedAt: new Date().toISOString(),
                  })
                )
                localStorage.setItem(
                  `schema_blob_${formId}`,
                  blobIdFromUrl
                )
                localStorage.setItem(
                  `index_${formId}`,
                  JSON.stringify({
                    formId,
                    schemaBlobId: blobIdFromUrl,
                    submissionBlobIds: [],
                    notes: [],
                  })
                )
              } catch {
                // localStorage might be blocked in some browsers
                // form still works without caching
              }
              
              console.log('✅ Schema loaded from URL blob:', schema.title)
              setSchema(schema)
              setIsLoading(false)
              return
            }
          } catch (walrusErr) {
            console.warn('Walrus fetch failed for blob from URL:', walrusErr)
            // Fall through to localStorage strategies
          }
        }
        
        // ══════════════════════════════════════════
        // STRATEGY 1: Check localStorage cache
        // (works in the same browser that created it)
        // ══════════════════════════════════════════
        const localCacheKeys = [
          `wf_cached_schema_${formId}`,
        ]
        
        for (const key of localCacheKeys) {
          try {
            const raw = localStorage.getItem(key)
            if (!raw) continue
            const parsed = JSON.parse(raw)
            const schema = parsed?.schema || parsed
            if (schema?.title && schema?.fields) {
              console.log('✅ Loaded from localStorage cache:', key)
              setSchema(schema)
              setIsLoading(false)
              return
            }
          } catch { continue }
        }
        
        // ══════════════════════════════════════════
        // STRATEGY 2: Get blobId from localStorage
        // then fetch from Walrus
        // ══════════════════════════════════════════
        let schemaBlobId: string | null = null
        
        // Check direct blob key
        const directBlob = localStorage.getItem(`schema_blob_${formId}`)
        if (directBlob && directBlob.length > 10) {
          schemaBlobId = directBlob.trim()
        }
        
        // Check index
        if (!schemaBlobId) {
          try {
            const indexRaw = localStorage.getItem(`index_${formId}`)
            if (indexRaw) {
              const index = JSON.parse(indexRaw)
              if (index?.schemaBlobId) schemaBlobId = index.schemaBlobId
            }
          } catch {}
        }
        
        // Search wallet records
        if (!schemaBlobId) {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i)
            if (!key?.startsWith('wf_') || !key.endsWith('_forms')) continue
            try {
              const records = JSON.parse(localStorage.getItem(key) || '[]')
              const match = records.find((r: any) => r.formId === formId)
              if (match?.schemaBlobId) {
                schemaBlobId = match.schemaBlobId
                break
              }
            } catch { continue }
          }
        }
        
        if (schemaBlobId) {
          console.log('Fetching from Walrus with localStorage blobId')
          const schema = await fetchFormSchema(schemaBlobId)
          if (schema?.title || schema?.fields) {
            schema.id = schema.id || formId
            schema.schemaBlobId = schemaBlobId
            setSchema(schema)
            setIsLoading(false)
            return
          }
        }
        
        // ══════════════════════════════════════════
        // ALL STRATEGIES FAILED
        // ══════════════════════════════════════════
        throw new Error(
          blobIdFromUrl
            ? `Could not fetch schema from Walrus.\nBlob ID: ${blobIdFromUrl.slice(0,20)}...\nWalrus may be temporarily unavailable. Please try again.`
            : `No schema found for this form.\n\nThis link is missing the blob parameter.\nAsk the form owner to share the link from their dashboard — it should contain "?blob=..." at the end.`
        )
        
      } catch (err: any) {
        console.error('Form load error:', err)
        setError(err.message)
        setIsLoading(false)
      }
    }
    
    // Background load registryInfo
    getFormFromRegistry(formId)
      .then((info) => {
        if (info) setRegistryInfo(info)
      })
      .catch((err) => console.warn('Background registry query failed:', err))

    loadForm()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formId, blobIdFromUrl])

  // Handle value change for form fields
  const handleFieldChange = (fieldId: string, value: any) => {
    setAnswers((prev) => ({
      ...prev,
      [fieldId]: value,
    }))
    // Clear field-specific error if user makes modifications
    if (errors[fieldId]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[fieldId]
        return next
      })
    }
  }

  // Field validation
  const validateForm = (): boolean => {
    if (!schema) return false
    const newErrors: Record<string, string> = {}

    schema.fields.forEach((field) => {
      const val = answers[field.id]
      if (field.required) {
        if (field.type === 'checkbox') {
          if (!Array.isArray(val) || val.length === 0) {
            newErrors[field.id] = 'At least one option must be selected'
          }
        } else if (field.type === 'confirm') {
          if (val !== true) {
            newErrors[field.id] = 'You must confirm this checkbox'
          }
        } else if (field.type === 'star_rating') {
          if (!val || val === 0) {
            newErrors[field.id] = 'Rating is required'
          }
        } else if (field.type === 'number') {
          if (val === undefined || val === null || val === '') {
            newErrors[field.id] = 'This field is required'
          }
        } else {
          if (!val || (typeof val === 'string' && val.trim() === '')) {
            newErrors[field.id] = 'This field is required'
          }
        }
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Form submission handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!schema) return

    // 1. Validate required fields
    if (!validateForm()) {
      setSubmitError('Please fix the errors in the form before submitting.')
      return
    }

    try {
      setIsSubmitting(true)
      setSubmitError(null)

      // 2. Map answers matching type constraints
      const answersArray: FieldAnswer[] = schema.fields.map((field) => {
        const val = answers[field.id]
        const answer: FieldAnswer = {
          fieldId: field.id,
          fieldType: field.type,
          value: '',
        }
        if ((field.type === 'screenshot' || field.type === 'video') && typeof val === 'string' && val) {
          answer.value = val
          answer.fileBlobId = val
        } else if (field.type === 'pdf_upload' && val && typeof val === 'object') {
          answer.value = val.blobId || ''
          answer.fileBlobId = val.blobId
          answer.fileName = val.fileName
          answer.fileSize = val.fileSize
          answer.fileType = 'pdf'
        } else {
          answer.value = val
        }
        return answer
      })

      // 1. Build the submission object
      const submissionId = uuidv4()
      const submission: Submission = {
        id: submissionId,
        formId: formId,
        formTitle: schema.title,
        answers: answersArray,
        submittedAt: new Date().toISOString(),
        blobId: '',
        submitterAddress: submitterAddress || 'anonymous',
        submitterAddressFull: submitterAddress || undefined,
      }

      // 2. Upload submission JSON to Walrus
      let submissionBlobId = `demo-blob-${submissionId}`
      if (formId !== 'demo') {
        submissionBlobId = await uploadSubmission(submission)
      }
      submission.blobId = submissionBlobId

      if (formId !== 'demo') {
        await addSubmissionToIndex(formId, {
          submissionId: submission.id,
          blobId: submissionBlobId,
          submittedAt: submission.submittedAt,
          formId,
        })
      }
      
      console.log('✅ Form submitted successfully. Count saved.')

      setSubmittedBlobId(submissionBlobId)
      setIsSubmitted(true)
    } catch (err: any) {
      console.error('Failed to submit form:', err)
      setSubmitError(err.message || 'An error occurred while uploading your submission to Walrus.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!formId) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-black flex items-center justify-center p-6 text-white">
        <div className="text-zinc-500 font-mono text-sm">Missing Form ID</div>
      </div>
    )
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-black flex items-center justify-center p-6 text-white">
        <FormSkeleton />
      </div>
    )
  }

  // Not found/error state
  if (error || !schema) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-black flex items-center justify-center p-6 text-white relative">
        <div style={{
          background: 'rgba(255,255,255,0.025)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '24px',
          padding: '48px 40px',
          maxWidth: '520px',
          margin: '0 auto',
          position: 'relative',
          textAlign: 'center',
        }}>
          {/* Top accent line — red for error */}
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0,
            height: '2px',
            background: 'linear-gradient(90deg, transparent, rgba(239,68,68,0.6), transparent)',
            borderRadius: '24px 24px 0 0',
          }} />
          
          {/* Icon */}
          <div style={{
            width: '56px', height: '56px',
            borderRadius: '50%',
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 20px',
            fontSize: '24px',
          }}>⚠</div>
          
          {/* Title */}
          <div style={{
            fontFamily: 'var(--font-syne), Syne, sans-serif',
            fontSize: '22px', fontWeight: '800',
            color: '#FFFFFF', letterSpacing: '-0.02em',
            marginBottom: '8px',
          }}>
            Form Not Found
          </div>
          
          {/* Error message */}
          <div style={{
            fontFamily: 'var(--font-inter), Inter, sans-serif',
            fontSize: '14px',
            color: 'rgba(255,255,255,0.4)',
            lineHeight: '1.7',
            marginBottom: '24px',
          }}>
            {blobIdFromUrl
              ? 'The form data could not be loaded from Walrus. Try again in a moment.'
              : 'This link is missing required data. Ask the form creator to copy the link from their WalrusForm dashboard.'
            }
          </div>
          
          {/* Debug info — shows the actual error */}
          <div style={{
            background: 'rgba(239,68,68,0.06)',
            border: '1px solid rgba(239,68,68,0.15)',
            borderRadius: '12px',
            padding: '14px 16px',
            marginBottom: '24px',
            textAlign: 'left',
          }}>
            <div style={{
              fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
              fontSize: '9px', textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: 'rgba(239,68,68,0.5)', marginBottom: '8px',
            }}>{"ERROR DETAILS"}</div>
            
            <div style={{
              fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
              fontSize: '11px', color: 'rgba(239,68,68,0.7)',
              lineHeight: '1.6', wordBreak: 'break-all',
            }}>
              {error}
            </div>
            
            <div style={{
              fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
              fontSize: '10px', color: 'rgba(255,255,255,0.2)',
              marginTop: '8px',
            }}>
              Form ID: {formId?.slice(0, 20)}...
            </div>
          </div>
          
          {/* Retry button */}
          <button
            onClick={() => window.location.reload()}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1.5px solid rgba(255,255,255,0.2)',
              borderRadius: '9999px',
              color: '#FFFFFF',
              fontFamily: 'var(--font-inter), Inter, sans-serif',
              fontSize: '14px', fontWeight: '600',
              padding: '12px 28px',
              cursor: 'pointer',
              transition: 'all 200ms ease',
              marginRight: '10px',
            }}
          >
            ↺ Try Again
          </button>
          
          {/* Back home */}
          <button
            onClick={() => window.location.href = '/'}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '9999px',
              color: 'rgba(255,255,255,0.4)',
              fontFamily: 'var(--font-inter), Inter, sans-serif',
              fontSize: '14px',
              padding: '12px 28px',
              cursor: 'pointer',
              transition: 'all 200ms ease',
            }}
          >
            ← Home
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-black text-white relative py-12 px-4">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-950/20 via-zinc-950 to-black pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-purple-500/20 to-transparent pointer-events-none" />

      {/* Confetti element */}
      {isSubmitted && <Confetti />}

      {/* Style Override block for Dynamic branding */}
      <style>{`
        @keyframes confetti-fall {
          0% {
            transform: translateY(-20px) rotate(0deg);
            opacity: 1;
          }
          100% {
            transform: translateY(100vh) rotate(720deg);
            opacity: 0;
          }
        }
        .animate-fall {
          animation-name: confetti-fall;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        input:focus, select:focus, textarea:focus, [contenteditable]:focus {
          border-color: ${schema.accentColor} !important;
          --tw-ring-color: ${schema.accentColor} !important;
          box-shadow: 0 0 0 2px ${schema.accentColor}40 !important;
        }
        button.text-amber-400, svg.text-amber-400 {
          color: ${schema.accentColor} !important;
        }
        [data-state="checked"] {
          background-color: ${schema.accentColor} !important;
          border-color: ${schema.accentColor} !important;
        }
      `}</style>

      <div className="max-w-2xl w-full mx-auto relative z-10">
        {formId === 'demo' && (
          <div className="mb-6 flex justify-start">
            <button
              onClick={() => window.location.href = '/'}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white rounded-lg text-sm font-medium transition-all flex items-center gap-2"
            >
              ← Back to Main Page
            </button>
          </div>
        )}

        {/* Error Alert Banner */}
        {submitError && (
          <div className="mb-6 bg-red-950/80 border border-red-900/60 p-4 rounded-xl flex items-center justify-between text-red-200 text-sm font-medium">
            <div className="flex items-center gap-3">
              <span>⚠️</span>
              <span>{submitError}</span>
            </div>
            <button
              onClick={() => setSubmitError(null)}
              className="p-1 hover:bg-red-900/40 rounded text-red-400 hover:text-red-200"
            >
              ✕
            </button>
          </div>
        )}

        {isSubmitted ? (
          // SUCCESS STATE
          <div className="bg-zinc-950/80 backdrop-blur-md border border-zinc-800 p-8 rounded-2xl text-center flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
            <div className="w-20 h-20 rounded-full bg-green-950/40 border border-green-500/30 flex items-center justify-center text-green-400 text-4xl animate-bounce">
              ✓
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-bold text-white">Submission Successful!</h2>
              <p className="text-sm text-zinc-400 mt-2">
                {schema.successMessage || 'Thank you! Your response has been submitted successfully.'}
              </p>
            </div>

            {submittedBlobId && (
              <div className="w-full text-left mt-2 bg-zinc-900/40 border border-zinc-800/80 p-4 rounded-xl flex flex-col gap-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  Submission Blob ID
                </label>
                <div className="w-full flex items-center gap-2 bg-zinc-950/85 border border-zinc-800 p-1.5 rounded-lg">
                  <input
                    type="text"
                    readOnly
                    value={submittedBlobId}
                    className="flex-1 bg-transparent border-none text-xs font-mono px-2 py-1 text-zinc-300 focus:outline-none focus:ring-0 select-all"
                  />
                  <button
                    type="button"
                    onClick={handleCopyBlobId}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-zinc-900 hover:bg-zinc-850 text-zinc-200 border border-zinc-800 hover:border-zinc-700 rounded-md transition-all active:scale-[0.97] cursor-pointer flex items-center gap-1.5 hover:text-white"
                  >
                    {copiedBlobId ? (
                      <>
                        <span className="text-green-400 font-bold">✓</span>
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path>
                        </svg>
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 p-3 bg-zinc-900/60 border border-zinc-800 rounded-xl w-full text-xs font-mono text-zinc-500">
              ⚡ Submission recorded on Walrus Storage Network.
            </div>
            
            <button
              type="button"
              onClick={() => {
                setIsSubmitted(false);
                setSubmittedBlobId(null);
                // Clear answers for a fresh form
                if (schema) {
                  const initialAnswers: Record<string, any> = {};
                  schema.fields.forEach((field) => {
                    if (field.type === 'checkbox') {
                      initialAnswers[field.id] = [];
                    } else if (field.type === 'confirm') {
                      initialAnswers[field.id] = false;
                    } else if (field.type === 'star_rating') {
                      initialAnswers[field.id] = 0;
                    } else {
                      initialAnswers[field.id] = '';
                    }
                  });
                  setAnswers(initialAnswers);
                }
              }}
              className="mt-2 w-full py-3 px-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl font-semibold transition-all border border-zinc-700 hover:border-zinc-600 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
              </svg>
              Refill Form
            </button>
          </div>
        ) : (
          // ACTIVE FORM STATE
          <form
            onSubmit={handleSubmit}
            className="bg-zinc-950/60 backdrop-blur-md border border-zinc-800/80 p-8 rounded-2xl shadow-2xl flex flex-col gap-6"
          >
            {schema.coverImageBlobId || schema.logoImageBlobId ? (
              <div style={{
                width: '100%',
                height: schema.coverImageBlobId ? '180px' : '80px',
                borderRadius: '16px 16px 0 0',
                overflow: 'hidden',
                position: 'relative',
                margin: '-32px -32px 0',
                background: schema.coverImageBlobId 
                  ? 'transparent' 
                  : `linear-gradient(to bottom right, rgba(255,255,255,0.03), rgba(255,255,255,0.01))`,
                borderBottom: schema.coverImageBlobId ? 'none' : '1px solid rgba(255,255,255,0.06)'
              }}>
                {schema.coverImageBlobId && (
                  <>
                    <img
                      src={getWalrusBlobURL(schema.coverImageBlobId)}
                      alt="Form Cover"
                      style={{
                        width: '100%', height: '100%',
                        objectFit: 'cover', display: 'block'
                      }}
                    />
                    <div style={{
                      position: 'absolute', bottom: 0, left: 0, right: 0,
                      height: '80px',
                      background: 'linear-gradient(to top, #09090b 0%, transparent 100%)'
                    }} />
                  </>
                )}

                {schema.logoImageBlobId && (
                  <div style={{
                    position: 'absolute',
                    bottom: schema.coverImageBlobId ? '-28px' : '12px',
                    left: '28px',
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    border: '3px solid #09090b',
                    overflow: 'hidden',
                    backgroundColor: '#09090b',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
                  }}>
                    <img
                      src={getWalrusBlobURL(schema.logoImageBlobId)}
                      alt="Form Logo"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div style={{
                height: '2px',
                background: `linear-gradient(to right, ${schema.accentColor}, #4f46e5)`,
                margin: '-32px -32px 0',
                borderRadius: '16px 16px 0 0'
              }} />
            )}

            {/* Header info */}
            <div 
              style={schema.logoImageBlobId && schema.coverImageBlobId ? { marginTop: '36px' } : undefined}
              className="flex flex-col gap-2"
            >
              <h1 className="text-3xl font-extrabold text-white tracking-tight">
                {schema.title}
              </h1>
              {schema.description && (
                <p className="text-sm text-zinc-400 whitespace-pre-line leading-relaxed">
                  {schema.description}
                </p>
              )}
            </div>

            <hr className="border-zinc-800/60" />

            {/* Input field list */}
            <div className="flex flex-col gap-6">
              {schema.fields.map((field) => (
                <FieldRenderer
                  key={field.id}
                  field={field}
                  value={answers[field.id]}
                  onChange={(val) => handleFieldChange(field.id, val)}
                  error={errors[field.id]}
                  disabled={isSubmitting}
                />
              ))}
            </div>

            <hr className="border-zinc-800/60 mt-4" />

            {/* Wallet Connect Optional Prompt */}
            {!currentAccount ? (
              <div style={{
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '14px',
                padding: '14px 18px',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}>
                <div>
                  <div style={{
                    fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                    fontSize: '10px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'rgba(255,255,255,0.3)',
                    marginBottom: '4px',
                  }}>
                    {`// OPTIONAL`}
                  </div>
                  <div style={{
                    fontFamily: 'var(--font-inter), Inter, sans-serif',
                    fontSize: '13px',
                    color: 'rgba(255,255,255,0.45)',
                    lineHeight: '1.5',
                  }}>
                    Connect your Sui wallet to verify your submission
                  </div>
                </div>
                <div style={{ flexShrink: 0 }}>
                  <WalletConnect />
                </div>
              </div>
            ) : (
              <div style={{
                background: 'rgba(0,200,150,0.04)',
                border: '1px solid rgba(0,200,150,0.15)',
                borderRadius: '14px',
                padding: '12px 18px',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}>
                <div style={{
                  width: '8px', height: '8px',
                  borderRadius: '50%',
                  background: 'rgba(0,200,150,0.9)',
                  flexShrink: 0,
                }} />
                <div style={{
                  fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                  fontSize: '11px',
                  color: 'rgba(0,200,150,0.8)',
                  letterSpacing: '0.06em',
                }}>
                  Submitting as: {currentAccount.address.slice(0,8)}...{currentAccount.address.slice(-6)}
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              style={{ backgroundColor: schema.accentColor }}
              className="w-full py-3.5 px-6 text-white font-semibold rounded-xl hover:brightness-110 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2 cursor-pointer shadow-lg shadow-purple-500/10"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 rounded-full border-2 border-t-white border-white/20 animate-spin" />
                  Saving Response...
                </>
              ) : (
                schema.submitButtonText || 'Submit Form'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
