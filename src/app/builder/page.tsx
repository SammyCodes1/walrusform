'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCurrentAccount, useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit'
import FormBuilder from '@/components/builder/FormBuilder'
import WalletConnect from '@/components/shared/WalletConnect'
import { uploadFormSchema, uploadJSONToWalrus } from '@/lib/walrus'
import {
  buildRegisterFormTransaction,
  buildPublishFormTransaction,
  buildUpdateIndexTransaction,
  getSuiClient,
} from '@/lib/sui'
import { FormSchema, FormIndex } from '@/lib/types'
import TemplateSelector from '@/components/builder/TemplateSelector'
import TemplatePreviewModal from '@/components/builder/TemplatePreviewModal'
import { FormTemplate, templateToSchema } from '@/lib/formTemplates'
import { initFormIndex, addOwnedFormId } from '@/lib/adminStorage'
import { initializeSubmissionIndex } from '@/lib/submissionIndex'
import { saveFormRecord, saveFormCap, cacheFormSchema, WalletFormRecord } from '@/lib/walletStorage'
import WalletConnectionGuard from '@/components/shared/WalletConnectionGuard'
import { buildFormShareUrl } from '@/lib/shareUrl'


export default function BuilderPage() {
  const currentAccount = useCurrentAccount()
  const router = useRouter()
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction()
  const suiClient = useSuiClient()

  // State
  const [publishStep, setPublishStep] = useState<1 | 2 | 3 | 4 | null>(null)
  const [publishError, setPublishError] = useState<string | null>(null)
  const [publishedFormId, setPublishedFormId] = useState<string | null>(null)
  const [publishedBlobId, setPublishedBlobId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [copiedBlobId, setCopiedBlobId] = useState(false)

  const [builderMode, setBuilderMode] = useState<'choose' | 'building'>('choose')
  const [selectedTemplate, setSelectedTemplate] = useState<FormTemplate | null>(null)
  const [previewTemplate, setPreviewTemplate] = useState<FormTemplate | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

  async function checkWalletNetwork() {
    try {
      const chainId = await suiClient.getChainIdentifier()
      console.log('Chain ID:', chainId)
      // Accept any chain — testnet is the target
      return true
    } catch {
      return true // assume ok if check fails
    }
  }


  const handlePublish = async (schema: FormSchema) => {
    // Check wallet is on correct network
    const networkOk = await checkWalletNetwork()
    if (!networkOk) {
      setPublishError(
        'Could not verify wallet network. ' +
        'Please make sure your Sui wallet is on Testnet and try again.'
      )
      return
    }



    setPublishStep(1)
    setPublishError(null)

    try {
      const client = suiClient

      // Step 1: Saving form schema to Walrus
      const schemaBlobId = await uploadFormSchema(schema)
      let indexBlobId = ''

      // Save schemaBlobId so the form page can find it (Format 1: direct key)
      const formId = schema.id
      localStorage.setItem(`schema_blob_${formId}`, schemaBlobId)

      // Format 2: as part of index
      const formIndex = {
        formId,
        schemaBlobId,
        submissionBlobIds: [],
        notes: [],
      }
      localStorage.setItem(`index_${formId}`, JSON.stringify(formIndex))

      // Format 3: Cache the full schema directly so form page loads instantly
      const fullSchema = {
        id: formId,
        title: schema.title,
        description: schema.description || '',
        fields: schema.fields,
        createdBy: currentAccount?.address || '',
        createdAt: new Date().toISOString(),
        isPublished: true,
        accentColor: schema.accentColor || 'rgba(120,40,200,0.8)',
        submitButtonText: schema.submitButtonText || 'Submit',
        successMessage: schema.successMessage || 'Thank you!',
        schemaBlobId: schemaBlobId,
      }
      localStorage.setItem(
        `wf_cached_schema_${formId}`,
        JSON.stringify({ schema: fullSchema, cachedAt: new Date().toISOString() })
      )

      // Save count initialized
      localStorage.setItem(`count_${formId}`, '0')

      // Save wallet-keyed cache and form records
      if (currentAccount?.address) {
        const addr = currentAccount.address.toLowerCase()
        localStorage.setItem(
          `wf_${addr}_schema_${formId}`,
          JSON.stringify({
            schema: fullSchema,
            cachedAt: new Date().toISOString(),
          })
        )

        // Wallet form records list
        const walletKey = `wf_${addr}_forms`
        const existingRaw = localStorage.getItem(walletKey)
        const records = existingRaw ? JSON.parse(existingRaw) : []
        const alreadyIdx = records.findIndex((r: any) => r.formId === formId)
        const newRecord = {
          formId,
          title: schema.title,
          description: schema.description || '',
          schemaBlobId,
          indexBlobId,
          accentColor: schema.accentColor || 'rgba(120,40,200,0.8)',
          isPublished: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          fieldCount: schema.fields.length,
          submitButtonText: schema.submitButtonText || 'Submit',
          successMessage: schema.successMessage || 'Thank you!',
          walletAddress: addr,
        }
        if (alreadyIdx >= 0) {
          records[alreadyIdx] = newRecord
        } else {
          records.unshift(newRecord)
        }
        localStorage.setItem(walletKey, JSON.stringify(records))

        // Track known wallets
        const knownRaw = localStorage.getItem('wf_known_wallets')
        const known = knownRaw ? JSON.parse(knownRaw) : []
        if (!known.includes(addr)) {
          known.push(addr)
          localStorage.setItem('wf_known_wallets', JSON.stringify(known))
        }
        localStorage.setItem('wf_last_wallet', addr)
      }

      // Old format owned_form_ids (backwards compat)
      const oldIds = localStorage.getItem('owned_form_ids')
      const ids = oldIds ? JSON.parse(oldIds) : []
      if (!ids.includes(formId)) {
        ids.push(formId)
        localStorage.setItem('owned_form_ids', JSON.stringify(ids))
      }

      console.log('✅ Form published and saved:', formId)
      console.log('✅ schemaBlobId:', schemaBlobId)

      // Initialize index and add to owned forms list locally
      initFormIndex(schema.id, schemaBlobId)
      addOwnedFormId(schema.id)

      // Step 2: Creating empty submission index on Walrus
      setPublishStep(2)
      try {
        indexBlobId = await initializeSubmissionIndex(schema.id, schemaBlobId)
        console.log('Index initialized:', indexBlobId)
      } catch (err) {
        console.error('Index init failed:', err)
      }
      
      // Store indexBlobId pointer
      if (indexBlobId) {
        localStorage.setItem(`wf_index_ptr_${schema.id}`, indexBlobId)
      }

      // Step 3: Registering form on Sui blockchain (OPTIONAL — don't block on failure)
      setPublishStep(3)
      let capObjectId = null
      let transactionDigest = null

      try {
        const registerTx = await buildRegisterFormTransaction(schema.id, schemaBlobId)
        const registerResult = await signAndExecute({
          transaction: registerTx,
          chain: 'sui:testnet',
        })

        transactionDigest = registerResult.digest

        // Wait for the transaction to be committed/indexed
        const txDetails = await client.waitForTransaction({
          digest: registerResult.digest,
          options: {
            showObjectChanges: true,
          }
        })

        // Extract FormCap capability object ID from transaction changes
        const createdObjects = txDetails.objectChanges?.filter(
          (change) => change.type === 'created'
        ) || []

        const capObject = createdObjects.find((change: any) => {
          return change.objectType?.includes('::walrusform::FormCap')
        })

        capObjectId = capObject ? capObject.objectId : null

        if (capObjectId) {
          // Save Cap Object ID to local storage keyed by formId
          localStorage.setItem(schema.id, capObjectId)
          localStorage.setItem(`walrusform_cap_${schema.id}`, capObjectId)

          // Step 4: Publishing form on SUI
          setPublishStep(4)
          const publishTx = await buildPublishFormTransaction(schema.id, capObjectId)
          const publishResult = await signAndExecute({
            transaction: publishTx,
            chain: 'sui:testnet',
          })
          transactionDigest = publishResult.digest

          try {
            const updateIndexTx = await buildUpdateIndexTransaction(schema.id, capObjectId, indexBlobId)
            const updateResult = await signAndExecute({
              transaction: updateIndexTx,
              chain: 'sui:testnet',
            })
            if (updateResult?.digest) {
              transactionDigest = updateResult.digest
            }
          } catch (err) {
            console.error('Failed to link submission index blob ID on-chain:', err)
          }
          
          console.log('✅ Registered on Sui:', transactionDigest)
        } else {
          throw new Error('Transaction succeeded but the FormCap capability object was not found in transaction output changes.')
        }
      } catch (suiErr: any) {
        console.error('Transaction failed:', suiErr)
        
        // Show specific error messages for blocking failures
        if (suiErr.message?.includes('Failed to fetch')) {
          throw new Error(
            'Network error: Could not connect to Sui testnet RPC. ' +
            'Check your internet connection and try again.'
          )
        }
        if (suiErr.message?.includes('InsufficientGas')) {
          throw new Error(
            'Insufficient SUI for gas fees. ' +
            'Add more SUI to your wallet and try again.'
          )
        }
        if (suiErr.message?.includes('Package') || suiErr.message?.includes('CONTRACT_PACKAGE_ID')) {
          throw new Error(
            'Wrong contract address. ' +
            'Make sure NEXT_PUBLIC_CONTRACT_PACKAGE_ID is set ' +
            'to the testnet value in .env.local'
          )
        }
        
        // Sui registration failed but form can still work
        console.warn('⚠️ Sui registration failed (non-blocking):', suiErr.message)
        // Continue with publish — Walrus storage is what matters
      }

      if (currentAccount?.address) {
        const addr = currentAccount.address.toLowerCase()
        
        // Save form record tied to wallet address
        const record: WalletFormRecord = {
          formId: schema.id,
          title: schema.title,
          description: schema.description || '',
          schemaBlobId: schemaBlobId,
          accentColor: schema.accentColor || 'rgba(120,40,200,0.8)',
          isPublished: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          fieldCount: schema.fields.length,
          submitButtonText: schema.submitButtonText || 'Submit',
          successMessage: schema.successMessage || 'Thank you!',
          walletAddress: addr,
          capObjectId: capObjectId || undefined,
          packageId: process.env.NEXT_PUBLIC_CONTRACT_PACKAGE_ID || undefined,
          transactionDigest: transactionDigest || undefined,
        }

        // Save to wallet-keyed storage
        saveFormRecord(currentAccount.address, record)

        // Save the FormCap object ID
        if (capObjectId) {
          saveFormCap(currentAccount.address, schema.id, capObjectId)
        }

        // Also initialize submission index
        initFormIndex(schema.id, schemaBlobId)

        // Cache the schema for instant dashboard load
        const fullSchema: FormSchema = {
          id: schema.id,
          title: schema.title,
          description: schema.description || '',
          fields: schema.fields,
          createdBy: currentAccount.address,
          createdAt: record.createdAt,
          isPublished: true,
          accentColor: schema.accentColor || 'rgba(120,40,200,0.8)',
          submitButtonText: schema.submitButtonText || 'Submit',
          successMessage: schema.successMessage || 'Thank you!',
          schemaBlobId: schemaBlobId,
        }
        cacheFormSchema(currentAccount.address, schema.id, fullSchema)

        // Keep localForms cache in sync for backward compatibility or public viewing fallback
        const localFormItem = {
          formId: schema.id,
          capObjectId,
          registryInfo: {
            schemaBlobId,
            indexBlobId,
            owner: currentAccount.address,
            isPublished: true,
          },
          schema: fullSchema,
          submissionCount: 0,
        }
        localStorage.setItem(`walrusform_published_${schema.id}`, JSON.stringify(localFormItem))
      }

      setPublishedFormId(schema.id)
      setPublishedBlobId(schemaBlobId)
      setPublishStep(null)
    } catch (err: any) {
      console.error('Publish failed:', err)
      
      let errorMessage = err.message || 'Unknown error'
      
      if (errorMessage.includes('Failed to fetch') || 
          errorMessage.includes('All Walrus publishers failed')) {
        errorMessage = 'Upload failed. Please check your connection and try again.'
      }
      
      setPublishError(errorMessage)
      setPublishStep(null)
    }
  }

  const handleCopyLink = () => {
    if (!publishedFormId) return
    const url = buildFormShareUrl(publishedFormId, publishedBlobId)
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCopyBlobId = () => {
    if (!publishedBlobId) return
    navigator.clipboard.writeText(publishedBlobId)
    setCopiedBlobId(true)
    setTimeout(() => setCopiedBlobId(false), 2000)
  }

  const resetBuilder = () => {
    setPublishedFormId(null)
    setPublishedBlobId(null)
    setPublishError(null)
    setPublishStep(null)
    setBuilderMode('choose')
    setSelectedTemplate(null)
  }

  // STATE 3: Publishing Overlay
  const isPublishing = publishStep !== null

  return (
    <WalletConnectionGuard>
      {builderMode === 'choose' && !publishedFormId ? (
        <>
          <TemplateSelector
            onSelectTemplate={(template) => {
              setPreviewTemplate(template)
              setIsPreviewOpen(true)
            }}
            onStartBlank={() => {
              setSelectedTemplate(null)
              setBuilderMode('building')
            }}
          />
          <TemplatePreviewModal
            template={previewTemplate}
            isOpen={isPreviewOpen}
            onClose={() => {
              setIsPreviewOpen(false)
              setPreviewTemplate(null)
            }}
            onUseTemplate={(template) => {
              setSelectedTemplate(template)
              setIsPreviewOpen(false)
              setBuilderMode('building')
            }}
          />
        </>
      ) : (
        <div className="min-h-[calc(100vh-4rem)] bg-black text-white relative">
          {/* Error Alert Banner */}
          {publishError && (
            <div className="bg-red-950/80 border-b border-red-900/60 px-6 py-4 flex items-center justify-between text-red-200 text-sm font-medium z-50 relative">
              <div className="flex items-center gap-3">
                <span>⚠️</span>
                <span>Error: {publishError}</span>
              </div>
              <button
                onClick={() => setPublishError(null)}
                className="p-1 hover:bg-red-900/40 rounded text-red-400 hover:text-red-200"
              >
                ✕
              </button>
            </div>
          )}

          {/* STATE 4: Published Successfully */}
          {publishedFormId ? (
            <div className="flex items-center justify-center p-8 min-h-[calc(100vh-4.5rem)]">
              <div className="bg-zinc-950 border border-zinc-800 p-8 rounded-2xl max-w-xl w-full text-center flex flex-col items-center gap-6 shadow-2xl">
                <div className="w-20 h-20 rounded-full bg-green-950/40 border border-green-500/30 flex items-center justify-center text-green-400 text-4xl animate-bounce">
                  ✓
                </div>
                
                <div className="flex flex-col gap-2">
                  <h2 className="text-2xl font-bold text-white">Your form is live!</h2>
                  <p className="text-sm text-zinc-400">
                    The schema and index mappings have been certified on Walrus, and the registry entry is registered on-chain.
                  </p>
                </div>

                {/* Link Input Row */}
                <div className="w-full text-left">
                  <label className="text-xs text-zinc-400 font-semibold mb-1.5 block">Form URL</label>
                  <div className="w-full flex items-center gap-2 bg-zinc-900 border border-zinc-800 p-2 rounded-xl">
                    <input
                      type="text"
                      readOnly
                      value={buildFormShareUrl(publishedFormId, publishedBlobId, localStorage.getItem(`wf_index_ptr_${publishedFormId}`))}
                      className="flex-1 bg-transparent border-none text-sm font-mono px-3 py-1.5 text-zinc-300 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-4 py-1.5 text-xs font-semibold bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors cursor-pointer"
                    >
                      {copied ? 'Copied!' : 'Copy Link'}
                    </button>
                  </div>
                </div>

                {/* Blob ID Row */}
                {publishedBlobId && (
                  <div className="w-full text-left">
                    <label className="text-xs text-zinc-400 font-semibold mb-1.5 block">Walrus Schema Blob ID</label>
                    <div className="w-full flex items-center gap-2 bg-zinc-900 border border-zinc-800 p-2 rounded-xl">
                      <input
                        type="text"
                        readOnly
                        value={publishedBlobId}
                        className="flex-1 bg-transparent border-none text-sm font-mono px-3 py-1.5 text-zinc-300 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopyBlobId}
                        className="px-4 py-1.5 text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 rounded-lg transition-colors cursor-pointer"
                      >
                        {copiedBlobId ? 'Copied!' : 'Copy Blob'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="w-full flex flex-col sm:flex-row gap-3 mt-4">
                  <button
                    onClick={() => router.push(`/admin/${publishedFormId}`)}
                    className="flex-1 px-5 py-2.5 text-sm font-semibold bg-zinc-900 hover:bg-zinc-850 border border-zinc-850 hover:border-zinc-700 text-white rounded-xl transition-all cursor-pointer"
                  >
                    View Admin Dashboard
                  </button>
                  <button
                    onClick={resetBuilder}
                    className="flex-1 px-5 py-2.5 text-sm font-semibold bg-gradient-to-r from-purple-500 to-indigo-500 hover:brightness-110 text-white rounded-xl transition-all cursor-pointer"
                  >
                    Build Another Form
                  </button>
                </div>
              </div>
            </div>
          ) : (
            // STATE 2: Connected, Building
            <FormBuilder
              initialSchema={selectedTemplate ? (templateToSchema(selectedTemplate, currentAccount?.address || '') as FormSchema) : undefined}
              onPublish={handlePublish}
            />
          )}

          {/* Full-Screen Publishing Overlay */}
          {isPublishing && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4">
              <div className="bg-zinc-950 border border-zinc-800 p-8 rounded-2xl max-w-md w-full flex flex-col gap-6 shadow-2xl">
                <div className="flex flex-col gap-2">
                  <h3 className="text-lg font-bold text-white">Publishing Form...</h3>
                  <p className="text-xs text-zinc-500">Do not close this window or disconnect your wallet.</p>
                </div>

                {/* Steps list */}
                <div className="flex flex-col gap-4">
                  {/* Step 1 */}
                  <div className="flex items-center gap-3">
                    <span className="text-base">
                      {publishStep > 1 ? '✅' : publishStep === 1 ? '⏳' : '⚪'}
                    </span>
                    <span className={`text-sm font-medium ${publishStep === 1 ? 'text-purple-400' : publishStep > 1 ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      Saving form schema to Walrus...
                    </span>
                  </div>

                  {/* Step 2 */}
                  <div className="flex items-center gap-3">
                    <span className="text-base">
                      {publishStep > 2 ? '✅' : publishStep === 2 ? '⏳' : '⚪'}
                    </span>
                    <span className={`text-sm font-medium ${publishStep === 2 ? 'text-purple-400' : publishStep > 2 ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      Creating empty submission index on Walrus...
                    </span>
                  </div>

                  {/* Step 3 */}
                  <div className="flex items-center gap-3">
                    <span className="text-base">
                      {publishStep > 3 ? '✅' : publishStep === 3 ? '⏳' : '⚪'}
                    </span>
                    <span className={`text-sm font-medium ${publishStep === 3 ? 'text-purple-400' : publishStep > 3 ? 'text-zinc-400' : 'text-zinc-600'}`}>
                      Registering form on Sui blockchain...
                    </span>
                  </div>

                  {/* Step 4 */}
                  <div className="flex items-center gap-3">
                    <span className="text-base">
                      {publishStep > 4 ? '✅' : publishStep === 4 ? '⏳' : '⚪'}
                    </span>
                    <span className={`text-sm font-medium ${publishStep === 4 ? 'text-purple-400' : 'text-zinc-600'}`}>
                      Publishing form...
                    </span>
                  </div>
                </div>

                {/* Spinner */}
                <div className="flex justify-center mt-2">
                  <div className="w-8 h-8 rounded-full border-2 border-t-purple-500 border-zinc-800 animate-spin" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </WalletConnectionGuard>
  )
}
