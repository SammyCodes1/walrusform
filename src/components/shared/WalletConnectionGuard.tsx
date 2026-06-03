'use client'

import React from 'react'
import { useCurrentAccount } from '@mysten/dapp-kit'
import { getLastConnectedWallet } from '@/lib/walletStorage'
import WalletConnect from './WalletConnect'

interface WalletConnectionGuardProps {
  children: React.ReactNode
  loadingMessage?: string
}

export default function WalletConnectionGuard({
  children,
  loadingMessage = 'Checking connection status...'
}: WalletConnectionGuardProps) {
  const currentAccount = useCurrentAccount()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const lastWallet = mounted ? getLastConnectedWallet() : null

  // If connected, show children
  if (currentAccount) {
    return <>{children}</>
  }

  // If not connected and there was a wallet previously connected
  if (lastWallet) {
    const truncated = `${lastWallet.slice(0, 8)}...${lastWallet.slice(-6)}`
    
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] p-6 bg-black">
        <div className="relative bg-zinc-950 border border-zinc-800 p-10 rounded-2xl max-w-[440px] w-full text-center shadow-2xl overflow-hidden">
          {/* Top gradient line */}
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-indigo-500 to-teal-400" />
          
          <div className="text-[40px] opacity-40 mb-5 leading-none">🔐</div>
          
          <h2 className="text-2xl font-bold text-white tracking-tight font-sans">
            Welcome back
          </h2>
          
          <div className="text-[11px] font-mono text-zinc-500 tracking-[0.06em] mt-2.5 mb-2 uppercase">
            PREVIOUSLY CONNECTED
          </div>
          
          <div className="font-mono text-[13px] text-zinc-400 bg-white/[0.04] border border-white/[0.08] rounded-full px-3.5 py-2 inline-block mb-6 select-all">
            {truncated}
          </div>
          
          <p className="text-sm text-zinc-400 mb-7 leading-relaxed font-sans">
            Reconnect your wallet to access your forms and submissions.
          </p>
          
          <div className="flex justify-center">
            <WalletConnect />
          </div>
          
          {/* Divider */}
          <div className="my-5 h-[1px] bg-gradient-to-r from-transparent via-zinc-800 to-transparent" />
          
          <p className="text-[10px] font-mono text-zinc-600 tracking-[0.06em] leading-normal">
            Your forms are stored locally and on Walrus.<br />
            They will be restored automatically when you reconnect.
          </p>
        </div>
      </div>
    )
  }

  // If not connected and no last wallet
  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-4rem)] p-6 bg-black">
      <div className="relative bg-zinc-950 border border-zinc-800 p-10 rounded-2xl max-w-[440px] w-full text-center shadow-2xl overflow-hidden">
        {/* Top gradient line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-purple-500 via-indigo-500 to-teal-400" />
        
        <div className="text-[48px] opacity-20 mb-5 leading-none">🐋</div>
        
        <h2 className="text-2xl font-bold text-white tracking-tight font-sans">
          Connect your wallet
        </h2>
        
        <p className="text-sm text-zinc-400 mt-2.5 mb-7 leading-relaxed font-sans">
          Connect your Sui wallet to create and manage forms.
        </p>
        
        <div className="flex justify-center">
          <WalletConnect />
        </div>
      </div>
    </div>
  )
}
