'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit'
import {
  getFormRecords,
  saveLastConnectedWallet,
  getLastConnectedWallet,
  migrateOldData,
  registerWallet,
  WalletFormRecord,
  getWalletStats,
  WalletStats,
  saveFormRecord,
  deleteFormRecord,
} from '@/lib/walletStorage'
import { fetchFormSchema } from '@/lib/walrus'
import { cacheFormSchema, getCachedSchema } from '@/lib/walletStorage'
import { FormSchema } from '@/lib/types'

export type FormWithSchema = WalletFormRecord & {
  schema: FormSchema | null
  submissionCount: number
  isLoadingSchema: boolean
}

export function useWalletForms() {
  const currentAccount = useCurrentAccount()
  const [walletAddress, setWalletAddress] = useState<string | null>(null)

  useEffect(() => {
    setWalletAddress(currentAccount?.address || null)
  }, [currentAccount?.address])
  
  const [forms, setForms] = useState<FormWithSchema[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<WalletStats>({
    totalForms: 0,
    publishedForms: 0,
    totalSubmissions: 0,
  })
  
  const prevAddressRef = useRef<string | null>(null)
  const loadingRef = useRef(false)

  // Main function: load forms for a wallet address
  const loadFormsForWallet = useCallback(async (address: string) => {
    if (loadingRef.current) return
    loadingRef.current = true
    setIsLoading(true)
    setError(null)
    
    try {
      const addr = address.toLowerCase().trim()
      
      // 1. Register this wallet as known
      registerWallet(addr)
      
      // 2. Save as last connected wallet
      saveLastConnectedWallet(addr)
      
      // 3. Migrate any old non-wallet-keyed data
      migrateOldData(addr)
      
      // 4. Get all form records for this wallet
      const records = getFormRecords(addr)
      
      if (records.length === 0) {
        setForms([])
        setStats({ totalForms: 0, publishedForms: 0, totalSubmissions: 0 })
        return
      }
      
      // 5. Build initial forms list with cached data
      const initialForms: FormWithSchema[] = records.map(record => {
        const cachedSchema = getCachedSchema(addr, record.formId)
        const countStr = localStorage.getItem(`count_${record.formId}`)
        
        return {
          ...record,
          schema: cachedSchema,
          submissionCount: countStr ? parseInt(countStr, 10) : 0,
          isLoadingSchema: !cachedSchema,
        }
      })
      
      // Show cached data immediately
      setForms(initialForms)
      setStats(getWalletStats(addr))
      
      // 6. Background: fetch fresh schemas for uncached forms
      const uncachedForms = initialForms.filter(
        f => !f.schema && f.schemaBlobId
      )
      
      if (uncachedForms.length > 0) {
        // Fetch in parallel with concurrency limit of 3
        const chunks = []
        for (let i = 0; i < uncachedForms.length; i += 3) {
          chunks.push(uncachedForms.slice(i, i + 3))
        }
        
        for (const chunk of chunks) {
          await Promise.allSettled(
            chunk.map(async (form) => {
              try {
                const schema = await fetchFormSchema(form.schemaBlobId)
                
                // Cache the schema
                cacheFormSchema(addr, form.formId, schema)
                
                // Update the title in the record if it was a recovered form
                if (form.title === 'Recovered Form' && schema.title) {
                  const { saveFormRecord } = await import('@/lib/walletStorage')
                  saveFormRecord(addr, {
                    ...form,
                    title: schema.title,
                    description: schema.description || '',
                    fieldCount: schema.fields?.length || 0,
                    updatedAt: new Date().toISOString(),
                  })
                }
                
                // Update the form in state with fresh schema
                setForms(prev => prev.map(f =>
                  f.formId === form.formId
                    ? { ...f, schema, isLoadingSchema: false }
                    : f
                ))
                
              } catch (err) {
                console.error(`Failed to fetch schema for ${form.formId}`, err)
                setForms(prev => prev.map(f =>
                  f.formId === form.formId
                    ? { ...f, isLoadingSchema: false }
                    : f
                ))
              }
            })
          )
        }
      }
      
      // Final stats update
      setStats(getWalletStats(addr))
      
    } catch (err: any) {
      setError(err.message || 'Failed to load forms')
      console.error('Error loading wallet forms:', err)
    } finally {
      setIsLoading(false)
      loadingRef.current = false
    }
  }, [])

  // Watch wallet address changes
  useEffect(() => {
    if (walletAddress === prevAddressRef.current) return
    
    prevAddressRef.current = walletAddress
    
    if (walletAddress) {
      // Wallet connected — load its forms
      loadFormsForWallet(walletAddress)
    } else {
      // Wallet disconnected — clear forms from view
      // but data remains in localStorage keyed by address
      setForms([])
      setStats({ totalForms: 0, publishedForms: 0, totalSubmissions: 0 })
      setError(null)
    }
  }, [walletAddress, loadFormsForWallet])

  // Refresh counts periodically
  useEffect(() => {
    if (!walletAddress || forms.length === 0) return
    
    const interval = setInterval(() => {
      const addr = walletAddress.toLowerCase().trim()
      setForms(prev => prev.map(f => {
        const countStr = localStorage.getItem(`count_${f.formId}`)
        return {
          ...f,
          submissionCount: countStr ? parseInt(countStr, 10) : f.submissionCount,
        }
      }))
      setStats(getWalletStats(addr))
    }, 10000)
    
    return () => clearInterval(interval)
  }, [walletAddress, forms.length])

  // Manually refresh
  const refresh = useCallback(() => {
    if (walletAddress) {
      loadFormsForWallet(walletAddress)
    }
  }, [walletAddress, loadFormsForWallet])

  // Add a new form to the local state after publishing
  const addForm = useCallback((record: WalletFormRecord, schema: FormSchema) => {
    if (!walletAddress) return
    
    const addr = walletAddress.toLowerCase().trim()
    
    // Save to wallet storage
    saveFormRecord(addr, record)
    
    // Cache the schema
    cacheFormSchema(addr, record.formId, schema)
    
    // Add to local state immediately
    setForms(prev => [{
      ...record,
      schema,
      submissionCount: 0,
      isLoadingSchema: false,
    }, ...prev])
    
    setStats(getWalletStats(addr))
    
  }, [walletAddress])

  // Remove a form from local state after deletion
  const removeForm = useCallback((formId: string) => {
    if (!walletAddress) return
    
    const addr = walletAddress.toLowerCase().trim()
    deleteFormRecord(addr, formId)
    
    setForms(prev => prev.filter(f => f.formId !== formId))
    setStats(getWalletStats(addr))
    
  }, [walletAddress])

  return {
    walletAddress,
    forms,
    isLoading,
    error,
    stats,
    refresh,
    addForm,
    removeForm,
  }
}
