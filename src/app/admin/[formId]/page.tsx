'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useCurrentAccount } from '@mysten/dapp-kit'
import { getFormFromRegistry, getOwnedFormCaps } from '@/lib/sui'
import { fetchFormSchema, fetchSubmission, fetchJSONFromWalrus, getWalrusBlobURL } from '@/lib/walrus'
import { FormSchema, Submission, AdminState, FilterState, Priority, SortOption } from '@/lib/types'
import {
  getAdminState,
  saveNote,
  updatePriority,
  toggleStar,
  addTag,
  removeTag,
  exportToJSON,
  downloadFile
} from '@/lib/adminStorage'
import { buildFormShareUrl } from '@/lib/shareUrl'
import { readSubmissionIndex, saveIndexBlobId } from '@/lib/submissionIndex'
import { exportToExcel, exportToCSVSimple } from '@/lib/excelExport'

// Import admin sub-components
import { suiscanAddress } from '@/lib/suiLinks'
import PriorityBadge from '@/components/admin/PriorityBadge'
import NoteEditor from '@/components/admin/NoteEditor'
import TagManager from '@/components/admin/TagManager'
import SubmissionCard from '@/components/admin/SubmissionCard'
import SubmissionModal from '@/components/admin/SubmissionModal'
import FilterBar from '@/components/admin/FilterBar'
import WalletConnect from '@/components/shared/WalletConnect'
import WalletConnectionGuard from '@/components/shared/WalletConnectionGuard'
import SubmissionChart from '@/components/admin/SubmissionChart'

// Import custom google fonts
import { Space_Grotesk, JetBrains_Mono, Syne, IBM_Plex_Mono, Inter } from 'next/font/google'

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['700'],
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const syne = Syne({
  subsets: ['latin'],
  weight: ['800'],
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '700'],
})

// Priority ordering weights helper
const getPriorityWeight = (priority: Priority): number => {
  switch (priority) {
    case 'high':
      return 4
    case 'medium':
      return 3
    case 'low':
      return 2
    case 'done':
      return 1
    case 'none':
    default:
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

// Mock Demo Submissions
const DEMO_SUBMISSIONS: Submission[] = [
  {
    id: 'demo-sub-1',
    formId: 'demo',
    formTitle: 'WalrusForm Demo Feedback Form',
    submittedAt: new Date(Date.now() - 3600000 * 2.5).toISOString(), // 2.5 hours ago
    answers: [
      { fieldId: 'name', fieldType: 'short_text', value: 'Alice Smith' },
      { fieldId: 'email', fieldType: 'email', value: 'alice@mystenlabs.com' },
      { fieldId: 'rating', fieldType: 'star_rating', value: 5 },
      { fieldId: 'feedback', fieldType: 'rich_text', value: '<p>WalrusForm is super fast! Loving the <strong>decentralized storage</strong> model.</p>' },
      { fieldId: 'confirm', fieldType: 'confirm', value: true }
    ],
    blobId: 'demo-blob-sub-1'
  },
  {
    id: 'demo-sub-2',
    formId: 'demo',
    formTitle: 'WalrusForm Demo Feedback Form',
    submittedAt: new Date(Date.now() - 86400000 * 3.2).toISOString(), // 3.2 days ago
    answers: [
      { fieldId: 'name', fieldType: 'short_text', value: 'Bob Chen' },
      { fieldId: 'email', fieldType: 'email', value: 'bob@sui.io' },
      { fieldId: 'rating', fieldType: 'star_rating', value: 4 },
      { fieldId: 'feedback', fieldType: 'rich_text', value: '<p>The UI is gorgeous. Good job on the space theme!</p>' },
      { fieldId: 'confirm', fieldType: 'confirm', value: true }
    ],
    blobId: 'demo-blob-sub-2'
  }
]

// Skeleton Cards Grid Component
function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[12px]">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="bg-[#12121A] border border-white/5 rounded-[16px] p-[20px] h-[220px] flex flex-col justify-between animate-pulse"
        >
          <div className="flex justify-between items-center">
            <div className="h-3 w-16 bg-white/10 rounded" />
            <div className="h-5 w-12 bg-white/10 rounded-full" />
          </div>
          <div className="flex flex-col gap-3">
            <div className="h-3.5 w-3/4 bg-white/10 rounded" />
            <div className="h-3 w-1/2 bg-white/10 rounded" />
            <div className="h-3 w-5/6 bg-white/10 rounded" />
          </div>
          <div className="h-[1px] bg-white/[0.05]" />
          <div className="flex justify-between items-center">
            <div className="h-2 w-10 bg-white/10 rounded" />
            <div className="h-3 w-14 bg-white/10 rounded" />
          </div>
        </div>
      ))}
    </div>
  )
}

export default function AdminPage() {
  const params = useParams()
  const router = useRouter()
  const currentAccount = useCurrentAccount()
  const formId = params?.formId as string

  // State Variables
  const [schema, setSchema] = useState<FormSchema | null>(null)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [adminState, setAdminState] = useState<AdminState>({ notes: {} })
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(false)
  const [ownershipWarning, setOwnershipWarning] = useState(false)
  const [isOwner, setIsOwner] = useState<boolean | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Selected Submission Modal controls
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleSelectSubmission = (sub: Submission) => {
    setSelectedSubmission(sub)
    setIsModalOpen(true)
  }

  // Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  // Filter State
  const [filter, setFilter] = useState<FilterState>({
    search: '',
    priority: 'all',
    starred: 'all',
    tags: [],
    sortBy: 'newest',
  })

  const [isLive, setIsLive] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [liveCount, setLiveCount] = useState(0)
  const pollingRef = useRef<NodeJS.Timeout | null>(null)
  const prevCountRef = useRef(0)

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  // Trigger temporary toast
  const triggerToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => {
      setToastMessage(null)
    }, 2500)
  }

  // Load Admin Data on connection
  useEffect(() => {
    async function loadSubmissions(formId: string) {
      setIsLoadingSubmissions(true)
      
      try {
        console.log('Loading submissions for:', formId)
        
        // Step 1: Read the submission index from Walrus
        const index = await readSubmissionIndex(formId)
        
        console.log(`Index has ${index.submissions.length} submissions`)
        
        if (!index.submissions || index.submissions.length === 0) {
          setSubmissions([])
          setIsLoadingSubmissions(false)
          return
        }
        
        // Step 2: Fetch each submission from Walrus in parallel
        // Limit to 10 concurrent fetches
        const allPointers = index.submissions
        const results: any[] = []
        
        for (let i = 0; i < allPointers.length; i += 10) {
          const chunk = allPointers.slice(i, i + 10)
          const chunkResults = await Promise.allSettled(
            chunk.map(async (pointer) => {
              try {
                const sub = await fetchSubmission(pointer.blobId)
                return sub
              } catch (err) {
                console.warn('Failed to fetch submission:', pointer.blobId, err)
                return {
                  id: pointer.submissionId,
                  formId: pointer.formId,
                  formTitle: schema?.title || '',
                  answers: [],
                  submittedAt: pointer.submittedAt,
                  blobId: pointer.blobId,
                }
              }
            })
          )
          
          chunkResults.forEach(result => {
            if (result.status === 'fulfilled' && result.value) {
              results.push(result.value)
            }
          })
        }
        
        // Sort by submittedAt descending (newest first)
        results.sort((a, b) => 
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        )
        
        console.log(`✅ Loaded ${results.length} submissions`)
        setSubmissions(results)
        
        // Update count in localStorage
        localStorage.setItem(`count_${formId}`, String(results.length))
        
        prevCountRef.current = results.length
        setLastUpdated(new Date())
        
      } catch (err: any) {
        console.error('Failed to load submissions:', err)
        setSubmissions([])
      } finally {
        setIsLoadingSubmissions(false)
      }
    }

    if (!formId) return

    async function loadAdminData() {
      if (formId === 'demo') {
        setSchema(DEMO_SCHEMA)
        setSubmissions(DEMO_SUBMISSIONS)
        prevCountRef.current = DEMO_SUBMISSIONS.length
        setLastUpdated(new Date())
        setAdminState(getAdminState('demo'))
        setIsOwner(true)
        setIsLoading(false)
        document.title = 'Dashboard: Demo Form | WalrusForm'
        return
      }

      if (!currentAccount?.address) {
        setIsLoading(false)
        return
      }
      
      setIsLoading(true)
      setError(null)
      
      const walletAddr = currentAccount.address.toLowerCase()
      
      console.log('Loading admin for form:', formId)
      console.log('Wallet:', walletAddr)
      
      try {
        let isOwnerLocal = false
        let schemaBlobId: string | null = null
        let schemaData: FormSchema | null = null
        
        const walletFormsKey = `walrusform_local_forms_${currentAccount.address}`
        try {
          const raw = localStorage.getItem(walletFormsKey)
          if (raw) {
            const records = JSON.parse(raw)
            const match = records.find((r: any) => r.formId === formId)
            if (match) {
              isOwnerLocal = true
              schemaBlobId = match.schemaBlobId || match.registryInfo?.schemaBlobId || null
              schemaData = match.schema || null
              console.log('✅ Owner verified via wallet records')
            }
          }
        } catch {}

        if (!isOwnerLocal) {
          const walletFormsKeyAlt = `wf_${walletAddr}_forms`
          try {
            const raw = localStorage.getItem(walletFormsKeyAlt)
            if (raw) {
              const records = JSON.parse(raw)
              const match = records.find((r: any) => r.formId === formId)
              if (match) {
                isOwnerLocal = true
                schemaBlobId = match.schemaBlobId
                console.log('✅ Owner verified via wallet records alt')
              }
            }
          } catch {}
        }
        
        if (!isOwnerLocal) {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i)
            if (!key?.startsWith('wf_') || !key.endsWith('_forms')) continue
            try {
              const records = JSON.parse(localStorage.getItem(key) || '[]')
              const match = records.find((r: any) => r.formId === formId)
              if (match) {
                isOwnerLocal = true
                schemaBlobId = match.schemaBlobId
                console.log('✅ Owner found via key:', key)
                break
              }
            } catch { continue }
          }
        }
        
        if (!isOwnerLocal) {
          try {
            const legacyIds = localStorage.getItem('owned_form_ids')
            if (legacyIds) {
              const ids = JSON.parse(legacyIds)
              if (ids.includes(formId)) {
                isOwnerLocal = true
                console.log('✅ Owner found via legacy owned_form_ids')
              }
            }
          } catch {}
        }
        
        if (!isOwnerLocal) {
          const cap = localStorage.getItem(`cap_${formId}`) || localStorage.getItem(`walrusform_cap_${formId}`)
          if (cap) {
            isOwnerLocal = true
            console.log('✅ Owner found via FormCap record')
          }
        }
        
        if (!isOwnerLocal) {
          const indexRaw = localStorage.getItem(`index_${formId}`) || localStorage.getItem(`walrusform_index_${formId}`)
          if (indexRaw) {
            try {
              const index = JSON.parse(indexRaw)
              if (index?.formId === formId) {
                isOwnerLocal = true
                schemaBlobId = schemaBlobId || index.schemaBlobId
                console.log('✅ Owner found via form index')
              }
            } catch {}
          }
        }
        
        if (!schemaBlobId) {
          schemaBlobId = localStorage.getItem(`schema_blob_${formId}`)
        }
        
        if (!schemaData) {
          try {
            const cacheRaw = localStorage.getItem(`wf_cached_schema_${formId}`)
            if (cacheRaw) {
              const cached = JSON.parse(cacheRaw)
              schemaData = cached?.schema || null
              if (schemaData && !schemaBlobId) {
                schemaBlobId = schemaData.schemaBlobId || null
                isOwnerLocal = true
                console.log('✅ Owner found via cached schema')
              }
            }
          } catch {}
        }
        
        if (!isOwnerLocal) {
          console.log('Trying Sui RPC ownership check...')
          try {
            const caps = await getOwnedFormCaps(currentAccount.address)
            const ownsForm = caps.some((cap) => cap.formId === formId)

            if (ownsForm) {
              isOwnerLocal = true
              console.log('✅ Owner verified via Sui FormCap')
            }

            const result = await getFormFromRegistry(formId)
            if (result && result.owner) {
              const registryOwner = result.owner.toLowerCase()
              if (registryOwner === walletAddr) {
                isOwnerLocal = true
                schemaBlobId = schemaBlobId || result.schemaBlobId
                console.log('✅ Owner verified via Sui registry')
              } else if (!isOwnerLocal) {
                setIsOwner(false)
                setError('access_denied')
                setIsLoading(false)
                return
              }
            }
          } catch (suiErr) {
            console.warn('Sui registry check failed:', suiErr)
          }
        }
        
        if (!isOwnerLocal) {
          console.warn('Ownership not verified for:', formId)
          if (!schemaBlobId) {
            setError('not_found')
            setIsLoading(false)
            return
          }
        }
        
        if (!isOwnerLocal) {
          setOwnershipWarning(true)
        }
        
        setIsOwner(true)
        
        if (!schemaData && schemaBlobId) {
          try {
            console.log('Fetching schema from Walrus:', schemaBlobId)
            schemaData = await fetchFormSchema(schemaBlobId)
          } catch (walrusErr) {
            console.error('Walrus schema fetch failed:', walrusErr)
            try {
              const cacheRaw = localStorage.getItem(`wf_cached_schema_${formId}`)
              if (cacheRaw) {
                const cached = JSON.parse(cacheRaw)
                schemaData = cached?.schema || null
              }
            } catch {}
          }
        }
        
        if (!schemaData) {
          schemaData = {
            id: formId,
            title: 'Form ' + formId.slice(0, 8),
            description: '',
            fields: [],
            createdBy: currentAccount.address,
            createdAt: new Date().toISOString(),
            isPublished: true,
            accentColor: 'rgba(120,40,200,0.8)',
            submitButtonText: 'Submit',
            successMessage: 'Thank you!',
            schemaBlobId: schemaBlobId || '',
          }
          console.warn('Using minimal schema — full schema unavailable')
        }
        
        setSchema(schemaData)
        if (schemaData.title) {
          document.title = `Dashboard: ${schemaData.title} | WalrusForm`
        }
        
        await loadSubmissions(formId)
        
        const adminState = getAdminState(formId)
        setAdminState(adminState)
        
        setIsLoading(false)
        
      } catch (err: any) {
        console.error('Admin load error:', err)
        setError(err.message || 'Failed to load admin dashboard')
        setIsLoading(false)
      }
    }
    
    loadAdminData()

    const interval = setInterval(async () => {
      await loadSubmissions(formId)
    }, 15000)

    const onFocus = () => loadSubmissions(formId)
    window.addEventListener('focus', onFocus)
    
    let bc: BroadcastChannel | null = null
    try {
      bc = new BroadcastChannel('wf_submissions')
      bc.onmessage = (e) => {
        if (e.data?.type === 'NEW_SUBMISSION' && 
            e.data?.formId === formId) {
          console.log('📨 New submission broadcast received')
          if (e.data?.indexBlobId) {
            saveIndexBlobId(formId, e.data.indexBlobId)
          }
          loadSubmissions(formId)
        }
      }
    } catch {}

    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', onFocus)
      try { bc?.close() } catch {}
    }
  }, [formId, currentAccount])

  // Keep a ref to submissions to avoid restarting polling timer on submission updates
  const submissionsRef = useRef(submissions)
  useEffect(() => {
    submissionsRef.current = submissions
  }, [submissions])

  // Keep localStorage count in sync
  useEffect(() => {
    localStorage.setItem(`count_${formId}`, String(submissions.length))
  }, [submissions, formId])

  // Polling function
  const pollForNewSubmissions = useCallback(async (force?: boolean): Promise<void> => {
    try {
      if (formId === 'demo') {
        // Simulated demo mode submission
        const shouldSimulate = force || Math.random() < 0.2
        if (shouldSimulate) {
          const newId = `demo-sub-${Date.now()}`
          const names = ['Charlie Brown', 'Diana Prince', 'Evan Wright', 'Fiona Gallagher']
          const emails = ['charlie@peanuts.com', 'diana@wonder.com', 'evan@sui.io', 'fiona@gallagher.net']
          const ratings = [3, 4, 5]
          const feedbacks = [
            '<p>Love the area chart visualizations! 📈</p>',
            '<p>Live polling works flawlessly. Incredible experience.</p>',
            '<p>Decentralized form builder of the future! 🚀</p>'
          ]
          const randomIndex = Math.floor(Math.random() * names.length)
          const newSub: Submission = {
            id: newId,
            formId: 'demo',
            formTitle: 'WalrusForm Demo Feedback Form',
            submittedAt: new Date().toISOString(),
            answers: [
              { fieldId: 'name', fieldType: 'short_text', value: names[randomIndex] },
              { fieldId: 'email', fieldType: 'email', value: emails[randomIndex] },
              { fieldId: 'rating', fieldType: 'star_rating', value: ratings[Math.floor(Math.random() * ratings.length)] },
              { fieldId: 'feedback', fieldType: 'rich_text', value: feedbacks[Math.floor(Math.random() * feedbacks.length)] },
              { fieldId: 'confirm', fieldType: 'confirm', value: true }
            ],
            blobId: `demo-blob-${newId}`
          }
          
          setSubmissions(prev => [...prev, newSub])
          prevCountRef.current = prevCountRef.current + 1
          setLiveCount(1)
          setTimeout(() => setLiveCount(0), 3000)
        }
        setLastUpdated(new Date())
        return
      }

      const index = await readSubmissionIndex(formId)
      if (!index?.submissions) return
      
      const currentCount = index.submissions.length
      
      // Only fetch new submissions if count changed
      if (currentCount > prevCountRef.current) {
        // Fetch only the new submissions
        const existingIds = new Set(submissionsRef.current.map(s => s.id))
        const newMetas = index.submissions.filter(
          (meta: any) => !existingIds.has(meta.submissionId)
        )
        
        if (newMetas.length > 0) {
          const newSubs = await Promise.all(
            newMetas.map((meta: any) => fetchSubmission(meta.blobId))
          )
          
          const validNewSubs = newSubs.filter((s): s is Submission => s !== null)
          if (validNewSubs.length > 0) {
            // Add to submissions state
            setSubmissions(prev => [...prev, ...validNewSubs])
            prevCountRef.current = currentCount
            
            // Flash notification
            setLiveCount(validNewSubs.length)
            setTimeout(() => setLiveCount(0), 3000)
          }
        }
      }
      
      setLastUpdated(new Date())
    } catch (error) {
      console.error('Polling error:', error)
    }
  }, [formId])

  // Start polling effect
  useEffect(() => {
    if (!isLive) {
      if (pollingRef.current) clearInterval(pollingRef.current)
      return
    }
    
    // Poll every 15 seconds
    pollingRef.current = setInterval(() => pollForNewSubmissions(), 15000)
    
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current)
    }
  }, [isLive, pollForNewSubmissions])

  // Cleanup polling effect on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current)
    }
  }, [])

  // Filtered & Sorted Submissions Selector
  const filteredSubmissions = useMemo(() => {
    return submissions
      .filter((sub) => {
        // 1. Search Query Match
        const searchLower = filter.search.toLowerCase().trim()
        if (searchLower) {
          const matches = sub.answers.some((ans) => {
            if (typeof ans.value === 'string') {
              return ans.value.toLowerCase().includes(searchLower)
            }
            if (Array.isArray(ans.value)) {
              return ans.value.some((item) => String(item).toLowerCase().includes(searchLower))
            }
            return false
          })
          if (!matches) return false
        }

        // 2. Priority Filter Match
        const note = adminState.notes[sub.id]
        const p = note?.priority || 'none'
        if (filter.priority !== 'all' && filter.priority !== p) {
          return false
        }

        // 3. Starred Filter Match
        const isStarred = note?.isStarred || false
        if (filter.starred === true && !isStarred) {
          return false
        }

        // 4. Tags Filter Match
        if (filter.tags.length > 0) {
          const tags = note?.tags || []
          const hasAllTags = filter.tags.every((t) => tags.includes(t))
          if (!hasAllTags) return false
        }

        return true
      })
      .sort((a, b) => {
        // 5. Sorting
        switch (filter.sortBy) {
          case 'oldest':
            return new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()
          case 'priority_high': {
            const wA = getPriorityWeight(adminState.notes[a.id]?.priority || 'none')
            const wB = getPriorityWeight(adminState.notes[b.id]?.priority || 'none')
            if (wA !== wB) return wB - wA
            return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
          }
          case 'priority_low': {
            const wA = getPriorityWeight(adminState.notes[a.id]?.priority || 'none')
            const wB = getPriorityWeight(adminState.notes[b.id]?.priority || 'none')
            if (wA !== wB) return wA - wB
            return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
          }
          case 'starred': {
            const sA = adminState.notes[a.id]?.isStarred ? 1 : 0
            const sB = adminState.notes[b.id]?.isStarred ? 1 : 0
            if (sA !== sB) return sB - sA
            return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
          }
          case 'newest':
          default:
            return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
        }
      })
  }, [submissions, adminState, filter])

  const sortedSubmissions = filteredSubmissions

  // Admin Actions
  const handlePriorityChange = (submissionId: string, priority: Priority) => {
    updatePriority(formId, submissionId, priority)
    const nextState = getAdminState(formId)
    setAdminState(nextState)

    // Sync selected modal details
    if (selectedSubmission?.id === submissionId) {
      setSelectedSubmission((prev) => (prev ? { ...prev } : null))
    }
  }

  const handleNoteChange = (submissionId: string, text: string) => {
    const existing = adminState.notes[submissionId]
    saveNote(formId, {
      submissionId,
      formId,
      note: text,
      priority: existing?.priority || 'none',
      tags: existing?.tags || [],
      isStarred: existing?.isStarred || false,
      updatedAt: new Date().toISOString(),
      createdAt: existing?.createdAt || new Date().toISOString(),
    })
    const nextState = getAdminState(formId)
    setAdminState(nextState)

    if (selectedSubmission?.id === submissionId) {
      setSelectedSubmission((prev) => (prev ? { ...prev } : null))
    }
  }

  const handleStarToggle = (submissionId: string) => {
    toggleStar(formId, submissionId)
    const nextState = getAdminState(formId)
    setAdminState(nextState)

    if (selectedSubmission?.id === submissionId) {
      setSelectedSubmission((prev) => (prev ? { ...prev } : null))
    }
  }

  const handleTagAdd = (submissionId: string, tag: string) => {
    addTag(formId, submissionId, tag)
    const nextState = getAdminState(formId)
    setAdminState(nextState)

    if (selectedSubmission?.id === submissionId) {
      setSelectedSubmission((prev) => (prev ? { ...prev } : null))
    }
  }

  const handleTagRemove = (submissionId: string, tag: string) => {
    removeTag(formId, submissionId, tag)
    const nextState = getAdminState(formId)
    setAdminState(nextState)

    if (selectedSubmission?.id === submissionId) {
      setSelectedSubmission((prev) => (prev ? { ...prev } : null))
    }
  }

  // Exports
  const handleExportExcel = () => {
    if (!schema || submissions.length === 0) {
      triggerToast('No submissions to export')
      return
    }
    try {
      exportToExcel(submissions, schema, adminState)
      triggerToast(`Exported ${submissions.length} submissions as Excel ✓`)
    } catch (err: any) {
      console.error('Excel export failed:', err)
      triggerToast('Export failed: ' + err.message)
    }
  }

  const handleExportCSV = () => {
    if (!schema || submissions.length === 0) {
      triggerToast('No submissions to export')
      return
    }
    const csv = exportToCSVSimple(submissions, schema, adminState)
    const safeTitle = (schema.title || 'submissions')
      .replace(/[^a-z0-9]/gi, '_').toLowerCase().slice(0, 30)
    const date = new Date().toISOString().split('T')[0]
    const filename = `${safeTitle}_${date}.csv`

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    triggerToast(`Exported ${submissions.length} submissions as CSV ✓`)
  }

  const handleExportJSON = () => {
    if (!schema || submissions.length === 0) {
      triggerToast('No submissions to export')
      return
    }
    
    const json = exportToJSON(submissions, schema, adminState)
    
    const formTitle = schema.title
      .replace(/[^a-z0-9]/gi, '_')
      .toLowerCase()
      .slice(0, 30)
    
    const date = new Date().toISOString().split('T')[0]
    const filename = `${formTitle}_submissions_${date}.json`
    
    downloadFile(json, filename, 'application/json')
    triggerToast(`Exported ${submissions.length} submissions as JSON`)
  }

  // Clipboard Copier
  const handleCopyLink = () => {
    const blobId = schema?.schemaBlobId || localStorage.getItem(`schema_blob_${formId}`)
    const url = buildFormShareUrl(formId as string, blobId)
    navigator.clipboard.writeText(url)
    triggerToast('Link copied!')
  }

  // Stats
  const totalSubmissionsCount = submissions.length
  const starredSubmissionsCount = Object.values(adminState.notes).filter(
    (n) => n.formId === formId && n.isStarred
  ).length
  const highPriorityCount = Object.values(adminState.notes).filter(
    (n) => n.formId === formId && n.priority === 'high'
  ).length
  const doneCount = Object.values(adminState.notes).filter(
    (n) => n.formId === formId && n.priority === 'done'
  ).length

  // Loading indicator screen
  if (isLoading) {
    return (
      <div className="min-h-screen bg-black text-white relative py-[80px] px-[32px] select-none">
        <div className="max-w-[960px] mx-auto flex flex-col gap-[20px]">
          {/* Header Placeholder */}
          <div className="flex justify-between items-center animate-pulse">
            <div className="flex flex-col gap-2 w-1/3">
              <div className="h-3 w-20 bg-white/10 rounded" />
              <div className="h-6 w-60 bg-white/10 rounded" />
              <div className="h-3 w-40 bg-white/10 rounded mt-1" />
            </div>
            <div className="flex gap-2">
              <div className="h-8 w-24 bg-white/10 rounded-lg" />
              <div className="h-8 w-24 bg-white/10 rounded-lg" />
            </div>
          </div>
          {/* Skeleton Grid */}
          <SkeletonGrid />
        </div>
      </div>
    )
  }

  // Access Denied ownership check
  if (error === 'access_denied' || (isOwner === false && formId !== 'demo')) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 text-white select-none">
        <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-2xl max-w-md w-full text-center flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
          <div className="text-[48px] opacity-30 select-none">🔒</div>
          <div className="flex flex-col gap-2">
            <h2 className={`${syne.className} text-[28px] font-extrabold text-white leading-tight`}>
              Access Denied
            </h2>
            <p className={`${inter.className} text-[14px] text-white/40 leading-[1.7]`}>
              This form belongs to a different wallet.
            </p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className={`${inter.className} w-full py-[13px] bg-white/[0.06] border-[1.5px] border-white/20 hover:bg-white/[0.1] text-[14px] font-semibold text-white rounded-full transition-all cursor-pointer focus:outline-none`}
          >
            ← Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  // Not Found Error
  if (error === 'not_found') {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 text-white select-none">
        <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-2xl max-w-md w-full text-center flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
          <div className="text-[44px] mb-[20px] select-none">🔍</div>
          <div className="flex flex-col gap-2">
            <h2 className={`${syne.className} text-[24px] font-extrabold text-white leading-tight tracking-[-0.02em] mb-[12px]`}>
              Form Not Found
            </h2>
            <p className={`${inter.className} text-[14px] text-white/40 leading-[1.7] mb-[28px]`}>
              This form could not be found in your records.
              It may have been created in a different browser.
            </p>
          </div>
          <div className="bg-white/[0.04] border border-white/10 rounded-xl p-3 mb-7 text-left w-full">
            <div className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.1em] text-white/20 mb-1.5`}> FORM ID </div>
            <div className={`${ibmPlexMono.className} text-[11px] text-white/40 break-all`}>{formId}</div>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className={`${inter.className} w-full py-[13px] bg-white/[0.06] border-[1.5px] border-white/20 hover:bg-white/[0.1] text-[14px] font-semibold text-white rounded-full transition-all cursor-pointer focus:outline-none`}
          >
            ← Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  // Generic Error check
  if (error || !schema) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 text-white select-none">
        <div className="bg-zinc-950 border border-zinc-900 p-8 rounded-2xl max-w-md w-full text-center flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />
          <div className="text-[44px] mb-[20px] select-none">⚠️</div>
          <div className="flex flex-col gap-2">
            <h2 className={`${syne.className} text-[24px] font-extrabold text-white leading-tight tracking-[-0.02em] mb-[12px]`}>
              Error Loading Admin
            </h2>
            <p className={`${inter.className} text-[14px] text-white/40 leading-[1.7] mb-[28px]`}>
              {error || 'Could not retrieve the form schema.'}
            </p>
          </div>
          <button
            onClick={() => router.push('/dashboard')}
            className={`${inter.className} w-full py-[13px] bg-white/[0.06] border-[1.5px] border-white/20 hover:bg-white/[0.1] text-[14px] font-semibold text-white rounded-full transition-all cursor-pointer focus:outline-none`}
          >
            ← Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const renderContent = () => {
    return (
      <div className="min-h-screen bg-black text-white relative select-none">
        {/* Background gradients */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-950/10 via-zinc-950 to-black pointer-events-none animate-pulse duration-[12s]" />

        <div className="relative z-10 max-w-[960px] mx-auto px-[32px] py-[80px] pb-[60px]">
          {ownershipWarning && (
            <div style={{
              background: 'rgba(245,158,11,0.08)',
              border: '1px solid rgba(245,158,11,0.2)',
              borderRadius: '14px',
              padding: '14px 20px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}>
              <span style={{ fontSize: '18px' }}>⚠️</span>
              <div>
                <div style={{
                  fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                  fontSize: '10px', textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'rgba(245,158,11,0.8)', marginBottom: '4px',
                }}> OWNERSHIP UNVERIFIED </div>
                <div style={{
                  fontFamily: 'var(--font-inter), Inter, sans-serif',
                  fontSize: '13px', color: 'rgba(255,255,255,0.5)',
                }}>
                  This form was created in a different browser.
                  Some features may be limited.
                </div>
              </div>
              <button
                onClick={() => setOwnershipWarning(false)}
                style={{
                  marginLeft: 'auto', background: 'transparent',
                  border: 'none', color: 'rgba(255,255,255,0.3)',
                  cursor: 'pointer', fontSize: '16px',
                }}
              >✕</button>
            </div>
          )}
          {/* PAGE HEADER */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 mb-[28px]">
            <div className="flex flex-col gap-2">
              <button
                onClick={() => router.push('/dashboard')}
                className={`${ibmPlexMono.className} text-[11px] text-white/40 hover:text-white uppercase tracking-[0.06em] font-semibold transition-colors flex items-center gap-1 w-max cursor-pointer bg-transparent border-none p-0 focus:outline-none mb-[6px]`}
              >
                ← All Forms
              </button>
              <span className={`${ibmPlexMono.className} text-[11px] uppercase tracking-[0.08em] text-[#6C63FF] font-bold mb-[4px]`}>
                {"ADMIN"}
              </span>
              <h1 className={`${syne.className} text-[28px] font-extrabold tracking-[-0.03em] leading-tight text-white`}>
                {schema?.title || 'Form Submissions'}
              </h1>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center gap-1">
                <button
                  onClick={handleExportExcel}
                  className={`${ibmPlexMono.className} py-[10px] px-[20px] text-xs font-bold uppercase tracking-[0.06em] rounded-xl transition-all cursor-pointer focus:outline-none`}
                  style={{
                    background: 'rgba(0,200,150,0.08)',
                    border: '1px solid rgba(0,200,150,0.25)',
                    color: 'rgba(0,200,150,0.9)',
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLElement
                    el.style.background = 'rgba(0,200,150,0.15)'
                    el.style.borderColor = 'rgba(0,200,150,0.5)'
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLElement
                    el.style.background = 'rgba(0,200,150,0.08)'
                    el.style.borderColor = 'rgba(0,200,150,0.25)'
                  }}
                >
                  EXPORT EXCEL ↓
                </button>
                <button
                  onClick={handleExportCSV}
                  className={`${ibmPlexMono.className} text-[9px] uppercase tracking-[0.06em] cursor-pointer bg-transparent border-none p-0 focus:outline-none hover:text-white transition-colors`}
                  style={{ color: 'rgba(255,255,255,0.2)' }}
                >
                  or export as .csv
                </button>
              </div>
              <button
                onClick={handleExportJSON}
                className={`${ibmPlexMono.className} py-[10px] px-[20px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 text-xs font-bold uppercase tracking-[0.06em] text-white rounded-xl transition-all cursor-pointer focus:outline-none self-start`}
              >
                EXPORT JSON ↓
              </button>
            </div>
          </div>

          {/* MAIN LAYOUT */}
          <div className="flex flex-col gap-[28px]">
{/* STATS ROW */}
              <div className="bg-zinc-950 border border-zinc-900 rounded-2xl p-[24px] flex flex-col gap-5 shadow-xl">
                <div className="flex flex-col gap-1.5">
                  <span className={`${ibmPlexMono.className} text-[10px] uppercase tracking-[0.08em] text-zinc-500 font-bold`}>
                    Total Responses
                  </span>
                  <span className={`${spaceGrotesk.className} text-4xl font-extrabold text-white`}>
                    {submissions.length}
                  </span>
                </div>
                
                <hr className="border-zinc-900" />
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-zinc-500 font-semibold">Starred</span>
                    <span className="text-sm font-bold text-yellow-500/90">{starredSubmissionsCount}</span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-zinc-500 font-semibold">High Priority</span>
                    <span className="text-sm font-bold text-red-500/90">{highPriorityCount}</span>
                  </div>
                </div>
              </div>


            {/* ANALYTICS CHART */}
              <SubmissionChart
                submissions={submissions}
                isLive={isLive}
                lastUpdated={lastUpdated}
                onRefresh={() => pollForNewSubmissions(true)}
              />

              <FilterBar
                filter={filter}
                onChange={setFilter}
                totalCount={submissions.length}
                filteredCount={sortedSubmissions.length}
              />

              {/* Submissions list */}
              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center px-1">
<div className="flex items-center gap-4">
                  <span className={`${ibmPlexMono.className} text-[10px] uppercase tracking-[0.08em] text-zinc-500 font-bold`}>
                    Responses ({sortedSubmissions.length})
                  </span>
                  <button
                    onClick={() => loadSubmissions(formId)}
                    disabled={isLoadingSubmissions}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '9999px',
                      color: 'rgba(255,255,255,0.4)',
                      fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                      fontSize: '10px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      padding: '5px 14px',
                      cursor: isLoadingSubmissions ? 'not-allowed' : 'pointer',
                      transition: 'all 150ms ease',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    {isLoadingSubmissions ? (
                      <>
                        <span style={{
                          width: '10px', height: '10px',
                          borderRadius: '50%',
                          border: '1.5px solid rgba(255,255,255,0.1)',
                          borderTop: '1.5px solid rgba(255,255,255,0.5)',
                          animation: 'spin 0.8s linear infinite',
                          display: 'inline-block',
                        }} />
                        Loading...
                      </>
                    ) : (
                      '↻ Refresh'
                    )}
                  </button>
                </div>
                  {/* Sort selector */}
                  <select
                    value={filter.sortBy}
                    onChange={(e) => setFilter({ ...filter, sortBy: e.target.value as SortOption })}
                    className="bg-zinc-950 border border-zinc-800 text-[10px] font-semibold text-zinc-400 px-2 py-1 rounded focus:outline-none cursor-pointer"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                  </select>
                </div>
                
                {isLoadingSubmissions && submissions.length === 0 ? (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '60px 40px',
                    gap: '16px',
                  }}>
                    <div style={{
                      width: '32px', height: '32px',
                      borderRadius: '50%',
                      border: '2px solid rgba(255,255,255,0.1)',
                      borderTop: '2px solid rgba(120,40,200,0.8)',
                      animation: 'spin 0.8s linear infinite',
                    }} />
                    <div style={{
                      fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                      fontSize: '11px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      color: 'rgba(255,255,255,0.3)',
                    }}>
                      Loading submissions from Walrus...
                    </div>
                  </div>
                ) : sortedSubmissions.length === 0 ? (
                  <div className="bg-zinc-950/40 border border-zinc-900 rounded-2xl p-8 text-center text-zinc-500 text-xs font-medium">
                    No submissions match filters.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5  overflow-y-auto pr-1">
                    {sortedSubmissions.map((sub, idx) => {
                      const isActive = selectedSubmission?.id === sub.id
                      const note = adminState.notes[sub.id]
                      
                      return (
                        <div
                          key={sub.id}
                          onClick={() => handleSelectSubmission(sub)}
                          className={`p-3.5 border rounded-xl flex flex-col gap-1.5 cursor-pointer transition-all duration-200 ${
                            isActive
                              ? 'bg-purple-950/20 border-purple-500/50 shadow-md shadow-purple-500/5'
                              : 'bg-zinc-950/60 border-zinc-900 hover:border-zinc-800 hover:bg-zinc-950'
                          }`}
                        >
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '12px',
                          }}>
                            <div style={{
                              fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                              fontSize: '10px',
                              color: 'rgba(255,255,255,0.2)',
                              letterSpacing: '0.06em',
                            }}>
                              #{sortedSubmissions.length - idx}
                            </div>
                            
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                            }}>
                              {sub.submitterAddress && 
                               sub.submitterAddress !== 'anonymous' ? (
                                <>
                                  <div style={{
                                    width: '6px', height: '6px',
                                    borderRadius: '50%',
                                    background: 'rgba(0,200,150,0.8)',
                                    flexShrink: 0,
                                  }} />
                                  <a
                                    href={suiscanAddress(sub.submitterAddressFull || sub.submitterAddress || '')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    style={{
                                      fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                                      fontSize: '11px',
                                      color: 'rgba(0,200,150,0.8)',
                                      background: 'rgba(0,200,150,0.06)',
                                      border: '1px solid rgba(0,200,150,0.15)',
                                      borderRadius: '9999px',
                                      padding: '3px 10px',
                                      cursor: 'pointer',
                                      letterSpacing: '0.04em',
                                      textDecoration: 'none',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      transition: 'all 150ms ease',
                                    }}
                                    onMouseEnter={e => {
                                      const el = e.currentTarget as HTMLElement
                                      el.style.background = 'rgba(0,200,150,0.12)'
                                      el.style.borderColor = 'rgba(0,200,150,0.35)'
                                    }}
                                    onMouseLeave={e => {
                                      const el = e.currentTarget as HTMLElement
                                      el.style.background = 'rgba(0,200,150,0.06)'
                                      el.style.borderColor = 'rgba(0,200,150,0.15)'
                                    }}
                                  >
                                    {sub.submitterAddress.slice(0, 8)}
                                    ...
                                    {sub.submitterAddress.slice(-6)}
                                    <span style={{ fontSize: '9px', opacity: 0.6 }}>↗</span>
                                  </a>
                                </>
                              ) : (
                                <span style={{
                                  fontFamily: 'var(--font-mono), IBM Plex Mono, monospace',
                                  fontSize: '11px',
                                  color: 'rgba(255,255,255,0.2)',
                                  letterSpacing: '0.04em',
                                  fontStyle: 'italic',
                                }}>
                                  anonymous
                                </span>
                              )}
                            </div>
                          </div>
                          
                          {/* Badges row */}
                          {(note?.priority && note.priority !== 'none' || note?.isStarred || (note?.tags || []).length > 0) && (
                            <div className="flex flex-wrap gap-1.5 mt-1">
                              {note?.isStarred && <span>⭐</span>}
                              {note?.priority && note.priority !== 'none' && (
                                <PriorityBadge
                                  priority={note.priority}
                                  onChange={(newPriority) => handlePriorityChange(sub.id, newPriority)}
                                />
                              )}
                              {(note?.tags || []).slice(0, 2).map((t) => (
                                <span key={t} className="px-1.5 py-0.5 text-[8px] font-mono bg-zinc-900 border border-zinc-800 text-zinc-400 rounded">
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

          </div>

          {/* SUBMISSION DETAIL MODAL */}
          {selectedSubmission && (
            <SubmissionModal
              isOpen={isModalOpen}
              onClose={() => setIsModalOpen(false)}
              submission={selectedSubmission}
              schema={schema}
              note={adminState.notes[selectedSubmission.id] || null}
              onPriorityChange={(priority) => handlePriorityChange(selectedSubmission.id, priority)}
              onNoteChange={(text) => handleNoteChange(selectedSubmission.id, text)}
              onStarToggle={() => handleStarToggle(selectedSubmission.id)}
              onTagAdd={(tag) => handleTagAdd(selectedSubmission.id, tag)}
              onTagRemove={(tag) => handleTagRemove(selectedSubmission.id, tag)}
            />
          )}

          {/* NEW SUBMISSION FLOATING TOAST */}
          {liveCount > 0 && (
            <>
              <style>{`
                @keyframes slideInDown {
                  from { transform: translateY(-20px); opacity: 0; }
                  to { transform: translateY(0); opacity: 1; }
                }
              `}</style>
              <div 
                className="fixed top-[80px] right-[24px] z-[200] bg-black/90 border border-[#00c896]/30 text-[#00c896] rounded-xl py-3 px-5 shadow-[0_0_20px_rgba(0,200,150,0.2)] flex items-center gap-2.5 transition-all duration-300"
                style={{ animation: 'slideInDown 0.3s ease-out' }}
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00c896] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00c896] shadow-[0_0_8px_rgba(0,200,150,0.8)]"></span>
                </span>
                <span className={`${ibmPlexMono.className} text-[12px] font-bold tracking-[0.06em] uppercase`}>
                  +{liveCount} New {liveCount === 1 ? 'Submission' : 'Submissions'} Received
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  if (formId === 'demo') {
    return renderContent()
  }

  return (
    <WalletConnectionGuard>
      {renderContent()}
    </WalletConnectionGuard>
  )
}
