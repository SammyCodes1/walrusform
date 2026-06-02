'use client'

import { useCurrentAccount, useDisconnectWallet, ConnectButton } from '@mysten/dapp-kit'

export default function WalletConnect() {
  const currentAccount = useCurrentAccount()
  const { mutate: disconnect } = useDisconnectWallet()

  if (currentAccount) {
    const address = currentAccount.address
    const truncatedAddress = `${address.slice(0, 6)}...${address.slice(-4)}`

    return (
      <div className="flex items-center gap-2.5">
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes pulseRing {
            0% {
              box-shadow: 0 0 0 0 rgba(0, 200, 150, 0.4);
            }
            70% {
              box-shadow: 0 0 0 6px rgba(0, 200, 150, 0);
            }
            100% {
              box-shadow: 0 0 0 0 rgba(0, 200, 150, 0);
            }
          }
        ` }} />

        {/* Wallet pill container */}
        <div className="group relative flex items-center gap-2 px-3.5 py-1.5 bg-white/[0.04] border border-white/10 rounded-full cursor-default select-none">
          {/* Pulsing status dot */}
          <span 
            className="w-1.5 h-1.5 rounded-full bg-[#00c896e6]" 
            style={{
              boxShadow: '0 0 0 0 rgba(0, 200, 150, 0.4)',
              animation: 'pulseRing 2s ease-out infinite'
            }}
          />
          {/* Truncated Address */}
          <span className="font-mono text-[11px] text-white/50">
            {truncatedAddress}
          </span>

          {/* Hover Tooltip */}
          <div className="absolute hidden group-hover:block left-1/2 -translate-x-1/2 top-full mt-2 w-max z-50 bg-[#06060F] border border-white/10 rounded-[10px] p-2.5 px-3.5 shadow-2xl text-left pointer-events-none">
            <div className="font-mono text-[10px] text-white/50 tracking-wider">
              CONNECTED WALLET
            </div>
            <div className="font-mono text-[10px] text-[#00ccaacc] mt-0.5 break-all select-all pointer-events-auto">
              {address}
            </div>
            <div className="font-mono text-[9px] text-white/20 mt-1">
              Forms are saved to this wallet
            </div>
          </div>
        </div>

        {/* Disconnect Button */}
        <button
          onClick={() => disconnect()}
          className="font-mono text-[9px] uppercase text-white/20 hover:text-red-500/70 cursor-pointer transition-colors duration-150 border-none bg-transparent py-1 px-2 focus:outline-none"
        >
          Disconnect
        </button>
      </div>
    )
  }

  return (
    <ConnectButton 
      connectText="Connect Wallet"
      className="px-4 py-2 text-sm bg-black hover:bg-zinc-900 text-purple-400 hover:text-purple-300 border border-purple-500/80 hover:border-purple-400 rounded-lg font-medium transition-colors cursor-pointer"
    />
  )
}
