'use client'

import { useEffect, useRef } from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit'
import { 
  registerWallet,
  saveLastConnectedWallet,
  migrateOldData,
} from '@/lib/walletStorage'

export function WalletWatcher() {
  const currentAccount = useCurrentAccount()
  const prevAddress = useRef<string | null>(null)
  
  useEffect(() => {
    const address = currentAccount?.address
    
    if (address && address !== prevAddress.current) {
      prevAddress.current = address
      
      // Register wallet
      registerWallet(address)
      saveLastConnectedWallet(address)
      
      // Run migration for any old data
      migrateOldData(address)
      
      console.log(`Wallet connected: ${address.slice(0,8)}...`)
    }
    
    if (!address && prevAddress.current) {
      console.log('Wallet disconnected')
      prevAddress.current = null
      // Note: we do NOT clear data on disconnect
      // Data stays in localStorage keyed by wallet address
    }
  }, [currentAccount?.address])
  
  return null // This component renders nothing
}
