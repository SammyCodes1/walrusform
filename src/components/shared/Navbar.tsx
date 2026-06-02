'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCurrentAccount } from '@mysten/dapp-kit'
import WalletConnect from './WalletConnect'

export default function Navbar() {
  const pathname = usePathname()
  const currentAccount = useCurrentAccount()
  const isHome = pathname === '/'

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-black/40 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo container */}
          <div className="flex-shrink-0 flex items-center">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-xl font-bold bg-gradient-to-r from-purple-500 via-indigo-400 to-teal-400 bg-clip-text text-transparent">
                🐋 WalrusForm
              </span>
            </Link>
          </div>

          {/* Navigation Links */}
          <div className="hidden sm:flex items-center gap-6">
            {isHome ? (
              <>
                <a href="#features" className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors">
                  Features
                </a>
                <a href="#how-it-works" className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors">
                  How It Works
                </a>
                <a href="#use-cases" className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors">
                  Use Cases
                </a>
              </>
            ) : (
              <>
                <Link href="/dashboard" className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors">
                  Dashboard
                </Link>
                <Link href="/builder" className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors">
                  Builder
                </Link>
              </>
            )}
          </div>

          {/* Wallet and Actions Row */}
          <div className="flex items-center gap-3">
            {currentAccount && (
              <Link
                href="/dashboard"
                className="hidden sm:inline-block px-3.5 py-1.5 text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-all"
              >
                Open Dashboard
              </Link>
            )}
            <WalletConnect />
          </div>
        </div>
      </div>
    </nav>
  )
}
