'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import * as Dialog from '@radix-ui/react-dialog'
import { useRef, useEffect } from 'react'
import WalletConnect from '@/components/shared/WalletConnect'
import DeleteConfirmModal from '@/components/shared/DeleteConfirmModal'
import { useWalletForms, FormWithSchema } from '@/hooks/useWalletForms'
import WalletConnectionGuard from '@/components/shared/WalletConnectionGuard'
import { fetchFormSchema } from '@/lib/walrus'
import { buildFormShareUrl } from '@/lib/shareUrl'

function SubmissionCountBadge({ count }: { count: number }) {
  const prevCountRef = useRef(count)
  const [animate, setAnimate] = useState(false)

  useEffect(() => {
    if (count > prevCountRef.current) {
      setAnimate(true)
      const t = setTimeout(() => setAnimate(false), 500)
      prevCountRef.current = count
      return () => clearTimeout(t)
    }
    prevCountRef.current = count
  }, [count])

  const style = count === 0 ? {
    color: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
  } : {
    color: 'rgba(0, 220, 170, 0.9)',
    backgroundColor: 'rgba(0, 200, 150, 0.08)',
    borderColor: 'rgba(0, 200, 150, 0.2)',
  }

  return (
    <span
      style={style}
      className={`px-2.5 py-0.5 text-xs font-bold border rounded-full transition-all duration-300 ${
        animate ? 'animate-count-pop scale-110' : ''
      }`}
    >
      {count}
    </span>
  )
}


function getSubmissionCountForForm(formId: string): number {
  const countStr = localStorage.getItem(`count_${formId}`)
  if (countStr !== null && countStr !== '') {
    const n = parseInt(countStr, 10)
    if (!isNaN(n)) return n
  }
  
  try {
    const indexRaw = localStorage.getItem(`index_${formId}`)
    if (indexRaw) {
      const index = JSON.parse(indexRaw)
      const arr = index?.submissionBlobIds
      if (Array.isArray(arr)) {
        localStorage.setItem(`count_${formId}`, String(arr.length))
        return arr.length
      }
    }
  } catch {}
  
  try {
    const subsRaw = localStorage.getItem(`submissions_${formId}`)
    if (subsRaw) {
      const subs = JSON.parse(subsRaw)
      if (Array.isArray(subs)) return subs.length
    }
  } catch {}
  
  try {
    const adminRaw = localStorage.getItem(`admin_state_${formId}`)
    if (adminRaw) {
      const adminState = JSON.parse(adminRaw)
      const noteCount = Object.keys(adminState?.notes || {}).length
      if (noteCount > 0) return noteCount
    }
  } catch {}
  
  return 0
}

export default function DashboardPage() {
  const router = useRouter()
  
  // Use custom wallet forms hook
  const {
    walletAddress,
    forms,
    isLoading,
    error: hookError,
    stats,
    refresh,
    removeForm,
  } = useWalletForms()

  // Local state
  const [error, setError] = useState<string | null>(null)
  const [copiedFormId, setCopiedFormId] = useState<string | null>(null)
  const [deletingFormId, setDeletingFormId] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [toast, setToast] = useState<{ 
    message: string
    type: 'success' | 'error' 
  } | null>(null)

  const [submissionCounts, setSubmissionCounts] = useState<Record<string, number>>({})

  function refreshAllCounts() {
    if (!forms || forms.length === 0) return
    const counts: Record<string, number> = {}
    forms.forEach(form => {
      const id = form.formId || (form as any).id
      counts[id] = getSubmissionCountForForm(id)
    })
    setSubmissionCounts(counts)
  }

  useEffect(() => {
    if (forms && forms.length > 0) refreshAllCounts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forms])

  useEffect(() => {
    if (!forms || forms.length === 0) return
    const interval = setInterval(refreshAllCounts, 8000)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forms])

  useEffect(() => {
    window.addEventListener('focus', refreshAllCounts)
    return () => window.removeEventListener('focus', refreshAllCounts)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forms])

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail
      if (detail?.formId && detail?.count !== undefined) {
        setSubmissionCounts(prev => ({
          ...prev,
          [detail.formId]: detail.count,
        }))
      }
    }
    window.addEventListener('wf:new_submission', handler)
    return () => window.removeEventListener('wf:new_submission', handler)
  }, [])

  useEffect(() => {
    let bc: BroadcastChannel | null = null
    try {
      bc = new BroadcastChannel('wf_submissions')
      bc.onmessage = (event) => {
        if (event.data?.type === 'NEW_SUBMISSION') {
          const { formId, count } = event.data
          if (formId && count !== undefined) {
            setSubmissionCounts(prev => ({
              ...prev,
              [formId]: count,
            }))
          }
        }
      }
    } catch {}
    return () => {
      try { bc?.close() } catch {}
    }
  }, [])


  // Selected form for QR Code sharing modal
  const [sharingForm, setSharingForm] = useState<FormWithSchema | null>(null)

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  // Sync component titles
  useEffect(() => {
    document.title = 'Dashboard | WalrusForm'
  }, [])

  // Copy Link Handler
  const getShareableLink = async (form: FormWithSchema) => {
    const blobId = form.schemaBlobId ||
      localStorage.getItem(`schema_blob_${form.formId}`) ||
      (() => {
        try {
          const raw = localStorage.getItem(`index_${form.formId}`)
          return raw ? JSON.parse(raw)?.schemaBlobId : null
        } catch { return null }
      })()
    
    if (!blobId) {
      showToast('Schema blob not found. Please republish this form.', 'error')
      return
    }
    
    const url = buildFormShareUrl(form.formId, blobId)
    await navigator.clipboard.writeText(url)
    setCopiedFormId(form.formId)
    setTimeout(() => setCopiedFormId(null), 2000)
    showToast('Shareable link copied! Works in any browser ✓')
  }

  function showToast(message: string, type: 'success' | 'error' = 'success') {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  async function handleDeleteForm(formId: string) {
    try {
      setIsDeleting(true)
      await new Promise(r => setTimeout(r, 800))
      removeForm(formId)
      setDeletingFormId(null)
      showToast('Form removed from dashboard')
    } catch {
      showToast('Failed to delete form', 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  // Re-fetch schema from Walrus for forms with broken caches
  async function handleRefetchSchema(formId: string, schemaBlobId: string) {
    try {
      const schema = await fetchFormSchema(schemaBlobId)
      localStorage.setItem(`wf_cached_schema_${formId}`, JSON.stringify({
        schema, cachedAt: new Date().toISOString()
      }))
      localStorage.setItem(`schema_blob_${formId}`, schemaBlobId)
      localStorage.setItem(`index_${formId}`, JSON.stringify({
        formId, schemaBlobId, submissionBlobIds: [], notes: []
      }))
      showToast('Form cache restored successfully!')
      refresh()
    } catch (err) {
      console.error('Re-fetch failed:', err)
      showToast('Could not restore form from Walrus', 'error')
    }
  }

  // Check if a form has its schema cached in localStorage
  function isFormCached(formId: string): boolean {
    return !!localStorage.getItem(`wf_cached_schema_${formId}`)
      || !!localStorage.getItem(`schema_blob_${formId}`)
  }

  // Calculate overall statistics
  const totalForms = stats.totalForms
  const totalSubmissions = stats.totalSubmissions
  const totalFields = forms.reduce((sum, item) => sum + (item.schema?.fields?.length || 0), 0)

  // Display errors from hook if present
  const activeError = error || hookError

  return (
    <WalletConnectionGuard>
      {isLoading ? (
        <div className="min-h-[calc(100vh-4rem)] bg-black text-white flex flex-col items-center justify-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-t-purple-500 border-zinc-800 animate-spin" />
          <span className="text-sm text-zinc-400 font-medium font-sans">Scanning owned assets on Sui...</span>
        </div>
      ) : (
        <div className="min-h-[calc(100vh-4rem)] bg-black text-white relative py-12 px-6">
          {/* Background radial glow */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-950/10 via-zinc-950 to-black pointer-events-none" />

          {/* Dynamic Style Block for animations */}
          <style dangerouslySetInnerHTML={{ __html: `
            @keyframes qr-scan {
              0%, 100% { top: 8%; opacity: 0.3; }
              50% { top: 92%; opacity: 1; }
            }
            .animate-scan {
              animation: qr-scan 2.5s infinite linear;
            }
            @keyframes countPop {
              0%   { transform: scale(1); }
              50%  { transform: scale(1.2); }
              100% { transform: scale(1); }
            }
            .animate-count-pop {
              animation: countPop 0.4s ease-out;
            }
            @keyframes shimmer {
              0% { opacity: 0.3; }
              50% { opacity: 0.8; }
              100% { opacity: 0.3; }
            }
            .animate-shimmer {
              animation: shimmer 1.5s ease-in-out infinite;
            }
          ` }} />

          <div className="max-w-6xl w-full mx-auto relative z-10 flex flex-col gap-8">
            {/* Error Alert Banner */}
            {activeError && (
              <div className="bg-red-950/80 border border-red-900/60 p-4 rounded-xl flex items-center justify-between text-red-200 text-sm font-medium">
                <div className="flex items-center gap-3">
                  <span>⚠️</span>
                  <span>{activeError}</span>
                </div>
                <button
                  onClick={() => setError(null)}
                  className="p-1 hover:bg-red-900/40 rounded text-red-400 hover:text-red-200"
                >
                  ✕
                </button>
              </div>
            )}

            {/* HEADER */}
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => router.push('/')}
                  className="text-[11px] text-white/40 hover:text-white uppercase tracking-[0.06em] font-semibold transition-colors flex items-center gap-1 w-max cursor-pointer bg-transparent border-none p-0 focus:outline-none mb-2"
                >
                  ← Back to Home
                </button>
                <h1 className="text-3xl font-extrabold text-white tracking-tight font-sans">My Forms</h1>
                <p className="text-xs text-zinc-400 font-medium">Manage forms registered on Sui and backed by Walrus.</p>
              </div>
              <button
                onClick={() => router.push('/builder')}
                className="px-5 py-2.5 text-xs font-bold bg-gradient-to-r from-purple-500 via-indigo-500 to-indigo-600 hover:brightness-110 text-white rounded-xl transition-all cursor-pointer shadow-lg shadow-purple-500/10"
              >
                Create New Form
              </button>
            </div>

            {/* STATS BAR */}
            {forms.length > 0 && (
              <div className="grid grid-cols-3 gap-6">
                {/* Stat 1 */}
                <div className="bg-zinc-950/40 border border-zinc-800/80 backdrop-blur-md p-5 rounded-2xl flex flex-col gap-1.5 shadow-xl">
                  <span className="text-xs font-semibold text-zinc-500">Forms Created</span>
                  <span className="text-2xl font-black text-white">{totalForms}</span>
                </div>
                {/* Stat 2 */}
                <div className="bg-zinc-950/40 border border-zinc-800/80 backdrop-blur-md p-5 rounded-2xl flex flex-col gap-1.5 shadow-xl">
                  <span className="text-xs font-semibold text-zinc-500">Total Submissions</span>
                  <span className="text-2xl font-black text-purple-400">{totalSubmissions}</span>
                </div>
                {/* Stat 3 */}
                <div className="bg-zinc-950/40 border border-zinc-800/80 backdrop-blur-md p-5 rounded-2xl flex flex-col gap-1.5 shadow-xl">
                  <span className="text-xs font-semibold text-zinc-500">Form Fields</span>
                  <span className="text-2xl font-black text-teal-400">{totalFields}</span>
                </div>
              </div>
            )}

            {/* FORMS LIST / EMPTY STATE */}
            {forms.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {forms.map((form) => {
                  const formattedDate = form.createdAt
                    ? new Date(form.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })
                    : 'Unknown'

                  return (
                    <div
                      key={form.formId}
                      style={{ borderLeftColor: form.accentColor, borderLeftWidth: '4px' }}
                      className="relative bg-zinc-950 border border-zinc-800 border-l-0 rounded-xl p-5 flex flex-col justify-between gap-5 shadow-xl hover:-translate-y-1 hover:shadow-2xl hover:border-zinc-700/80 transition-all group duration-200"
                    >
                      {/* Absolute corner delete button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDeletingFormId(form.formId)
                        }}
                        className="absolute top-[14px] right-[14px] w-[28px] h-[28px] rounded-[8px] bg-transparent border-none text-[13px] text-white/10 cursor-pointer flex items-center justify-center transition-all duration-150 hover:bg-red-500/10 hover:text-red-500/80 focus:outline-none"
                      >
                        ✕
                      </button>

                      <div className="flex flex-col gap-2">
                        {/* Header line status */}
                        <div className="flex items-center justify-between pr-8">
                          <span className="text-[10px] text-zinc-500 font-semibold">{formattedDate}</span>
                          <div className="flex items-center gap-1.5">
                            {!isFormCached(form.formId) && form.schemaBlobId && (
                              <span style={{
                                fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                                fontSize: '9px',
                                color: 'rgba(245,158,11,0.7)',
                                backgroundColor: 'rgba(245,158,11,0.08)',
                                border: '1px solid rgba(245,158,11,0.2)',
                                borderRadius: '4px',
                                padding: '1px 6px',
                                letterSpacing: '0.04em',
                              }}>⚠ Not cached</span>
                            )}
                            {form.isPublished ? (
                              <span className="px-2 py-0.5 text-[9px] font-bold bg-green-950/30 border border-green-900/40 text-green-400 rounded-md">
                                Published
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 text-[9px] font-bold bg-zinc-900 border border-zinc-850 text-zinc-500 rounded-md">
                                Draft
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Title & Description */}
                        <div className="flex flex-col gap-1">
                          <h2 className="text-lg font-bold text-white truncate font-sans leading-tight">
                            {form.title}
                          </h2>
                          {form.isLoadingSchema ? (
                            <div className="flex flex-col gap-1">
                              <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                                {form.description || 'Loading schema from Walrus...'}
                              </p>
                              <div 
                                className="animate-shimmer"
                                style={{
                                  height: '2px',
                                  width: '60%',
                                  background: 'rgba(255,255,255,0.06)',
                                  borderRadius: '9999px',
                                  marginTop: '8px'
                                }}
                              />
                            </div>
                          ) : (
                            <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                              {form.description || form.schema?.description || 'No description provided.'}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Submission Info & CTA buttons */}
                      <div className="flex flex-col gap-4">

                        {(() => {
                          const formId = form.formId || (form as any).id
                          const count = submissionCounts[formId] ?? getSubmissionCountForForm(formId)
                          return (
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginTop: '16px',
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <span style={{
                                  fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                                  fontSize: '11px',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.06em',
                                  color: 'rgba(255,255,255,0.3)',
                                }}>
                                  Submissions Received
                                </span>
                                <button
                                  onClick={() => {
                                    refreshAllCounts()
                                    const btn = document.getElementById(`refresh-${formId}`)
                                    if (btn) {
                                      btn.style.transform = 'rotate(360deg)'
                                      setTimeout(() => {
                                        btn.style.transform = 'rotate(0deg)'
                                      }, 500)
                                    }
                                  }}
                                  id={`refresh-${formId}`}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: 'rgba(255,255,255,0.2)',
                                    cursor: 'pointer',
                                    fontSize: '13px',
                                    padding: '2px 4px',
                                    transition: 'transform 500ms ease, color 150ms',
                                    marginLeft: '6px',
                                  }}
                                  onMouseEnter={e => {
                                    (e.target as HTMLElement).style.color = 'rgba(255,255,255,0.6)'
                                  }}
                                  onMouseLeave={e => {
                                    (e.target as HTMLElement).style.color = 'rgba(255,255,255,0.2)'
                                  }}
                                  title="Refresh count"
                                >↻</button>
                              </div>
                              <span style={{
                                fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                                fontSize: '12px',
                                fontWeight: 600,
                                background: count > 0 ? 'rgba(0,200,150,0.1)' : 'rgba(255,255,255,0.05)',
                                border: `1px solid ${count > 0 ? 'rgba(0,200,150,0.25)' : 'rgba(255,255,255,0.08)'}`,
                                color: count > 0 ? 'rgba(0,220,170,0.9)' : 'rgba(255,255,255,0.3)',
                                borderRadius: '9999px',
                                padding: '4px 12px',
                                minWidth: '32px',
                                textAlign: 'center',
                                transition: 'all 300ms ease',
                              }}>
                                {count}
                              </span>
                            </div>
                          )
                        })()}


                        <hr className="border-zinc-900" />

                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => router.push(`/admin/${form.formId}`)}
                            className="w-full py-2 bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-xs font-bold text-zinc-300 rounded-lg transition-colors cursor-pointer"
                          >
                            View Submissions
                          </button>
                          {/* Re-fetch button for uncached forms */}
                          {!isFormCached(form.formId) && form.schemaBlobId && (
                            <button
                              onClick={() => handleRefetchSchema(form.formId, form.schemaBlobId!)}
                              style={{
                                width: '100%',
                                padding: '7px 14px',
                                background: 'rgba(245,158,11,0.06)',
                                border: '1px solid rgba(245,158,11,0.2)',
                                borderRadius: '8px',
                                color: 'rgba(245,158,11,0.8)',
                                fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                                fontSize: '11px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 150ms ease',
                                letterSpacing: '0.04em',
                              }}
                            >
                              ↻ Re-fetch from Walrus
                            </button>
                          )}
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => getShareableLink(form)}
                              className="py-2 bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 text-xs font-semibold text-zinc-400 hover:text-white rounded-lg transition-all cursor-pointer"
                            >
                              {copiedFormId === form.formId ? 'Copied!' : 'Copy Link'}
                            </button>
                            <button
                              onClick={() => setSharingForm(form)}
                              className="py-2 bg-zinc-950 hover:bg-zinc-900 border border-zinc-850 text-xs font-semibold text-zinc-400 hover:text-white rounded-lg transition-all cursor-pointer"
                            >
                              Share
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setDeletingFormId(form.formId)
                            }}
                            className="w-full py-[6px] px-[14px] bg-transparent border border-red-500/15 text-red-500/50 hover:bg-red-500/8 hover:border-red-500/40 hover:text-red-500/90 rounded-full font-mono text-[11px] font-medium tracking-[0.06em] cursor-pointer transition-all duration-150 focus:outline-none flex items-center justify-center gap-1.5"
                          >
                            🗑 Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              // EMPTY STATE
              <div className="bg-zinc-950/40 border border-zinc-900 p-16 rounded-3xl text-center flex flex-col items-center justify-center gap-6 shadow-xl backdrop-blur-md">
                <div className="w-20 h-20 rounded-full bg-purple-950/20 border border-purple-500/20 flex items-center justify-center text-4xl animate-pulse">
                  🐋
                </div>
                <div className="flex flex-col gap-2 max-w-sm">
                  <h2 className="text-xl font-bold text-white font-sans">No forms yet</h2>
                  <p className="text-sm text-zinc-500">
                    Create your first decentralized form in minutes. Schemas and responses are stored completely on Walrus storage nodes.
                  </p>
                </div>
                <button
                  onClick={() => router.push('/builder')}
                  className="px-6 py-3 text-xs font-bold bg-gradient-to-r from-purple-500 to-indigo-500 hover:brightness-110 text-white rounded-xl transition-all cursor-pointer shadow-lg shadow-purple-500/10"
                >
                  Create Form
                </button>
              </div>
            )}
          </div>

          {/* SHARE MODAL (QR CODE) */}
          <Dialog.Root open={!!sharingForm} onOpenChange={(open) => !open && setSharingForm(null)}>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm transition-opacity" />
              <Dialog.Content className="fixed inset-0 sm:inset-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 z-50 w-full h-full sm:h-auto sm:max-w-md bg-zinc-950 border sm:border-zinc-800 rounded-none sm:rounded-2xl flex flex-col overflow-hidden shadow-2xl text-white focus:outline-none p-6">
                <div className="flex items-center justify-between pb-4 border-b border-zinc-900 mb-6">
                  <Dialog.Title className="font-bold text-white text-lg">
                    Share Form
                  </Dialog.Title>
                  <Dialog.Close className="p-1 hover:bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer">
                    ✕
                  </Dialog.Close>
                </div>

                {sharingForm && (
                  <div className="flex flex-col items-center gap-6">
                    <h3 className="text-sm font-bold text-zinc-300 text-center">{sharingForm.title}</h3>

                    {/* Animated Scanner QR Code Placeholder */}
                    <div className="w-48 h-48 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center p-4 relative overflow-hidden group">
                      <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/10 to-indigo-500/10 rounded-xl" />
                      <div className="w-full h-full border-2 border-dashed border-zinc-700/60 rounded flex items-center justify-center flex-col gap-2">
                        <span className="text-3xl">📱</span>
                        <span className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase">QR CODE PLACEHOLDER</span>
                      </div>
                      {/* Laser Beam scanner */}
                      <div className="absolute left-0 right-0 h-0.5 bg-purple-500/60 shadow-lg shadow-purple-500 top-2 animate-scan" />
                    </div>

                    <div className="w-full flex items-center gap-2 bg-zinc-900 border border-zinc-800 p-2 rounded-xl">
                      <input
                        type="text"
                        readOnly
                        value={buildFormShareUrl(sharingForm.formId, sharingForm.schemaBlobId)}
                        className="flex-1 bg-transparent border-none text-xs font-mono px-3 py-1.5 text-zinc-400 focus:outline-none"
                      />
                      <button
                        onClick={() => getShareableLink(sharingForm)}
                        className="px-4 py-1.5 text-xs font-semibold bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors cursor-pointer"
                      >
                        {copiedFormId === sharingForm.formId ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-zinc-900">
                  <Dialog.Close className="px-4 py-2 text-xs font-semibold bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-xl transition-all cursor-pointer">
                    Close
                  </Dialog.Close>
                </div>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>

          {/* DELETE CONFIRM MODAL */}
          <DeleteConfirmModal
            isOpen={deletingFormId !== null}
            formTitle={forms.find(f => f.formId === deletingFormId)?.title || 'this form'}
            onConfirm={() => deletingFormId && handleDeleteForm(deletingFormId)}
            onCancel={() => {
              if (!isDeleting) setDeletingFormId(null)
            }}
            isDeleting={isDeleting}
          />

          {/* TOAST NOTIFICATION */}
          {toast && (
            <div style={{
              position: 'fixed',
              bottom: '24px',
              right: '24px',
              zIndex: 400,
              background: toast.type === 'success' 
                ? 'rgba(0,200,150,0.1)' 
                : 'rgba(239,68,68,0.1)',
              border: `1px solid ${toast.type === 'success' 
                ? 'rgba(0,200,150,0.25)' 
                : 'rgba(239,68,68,0.25)'}`,
              color: toast.type === 'success' 
                ? 'rgba(0,220,170,0.95)' 
                : 'rgba(239,100,100,0.95)',
              borderRadius: '12px',
              padding: '12px 20px',
              fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
              fontSize: '12px',
              letterSpacing: '0.06em',
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
              animation: 'enterUp 0.3s cubic-bezier(0.16,1,0.3,1) both',
            }}>
              {toast.type === 'success' ? '✓ ' : '⚠ '}{toast.message}
            </div>
          )}
        </div>
      )}
    </WalletConnectionGuard>
  )
}
