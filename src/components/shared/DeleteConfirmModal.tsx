'use client'

import { Syne, IBM_Plex_Mono, Inter } from 'next/font/google'

const syne = Syne({
  subsets: ['latin'],
  weight: ['700'],
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '600'],
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['600', '700'],
})

interface DeleteConfirmModalProps {
  isOpen: boolean
  formTitle: string
  onConfirm: () => void
  onCancel: () => void
  isDeleting: boolean
}

export default function DeleteConfirmModal({
  isOpen,
  formTitle,
  onConfirm,
  onCancel,
  isDeleting,
}: DeleteConfirmModalProps) {
  if (!isOpen) return null

  return (
    <div
      onClick={() => {
        if (!isDeleting) onCancel()
      }}
      className="fixed inset-0 z-[300] bg-black/88 backdrop-blur-[12px] flex items-center justify-center p-[20px]"
    >
      <style>{`
        @keyframes enterUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-modal-enter {
          animation: enterUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .animate-spin-circle {
          animation: spin 0.8s linear infinite;
        }
      `}</style>

      {/* MODAL CARD */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-[#06060F] border border-red-500/20 rounded-[24px] p-[40px] max-w-[420px] w-full text-center shadow-[0_40px_120px_rgba(0,0,0,0.9),_0_0_0_1px_rgba(239,68,68,0.1)] animate-modal-enter focus:outline-none"
      >
        {/* TOP ACCENT LINE */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-red-500/60 to-transparent rounded-t-[24px]" />

        {/* Warning Icon Circle */}
        <div className="w-[56px] h-[56px] rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-[20px] text-[24px] text-red-500/90 font-sans">
          ⚠
        </div>

        {/* Title */}
        <h2 className={`${syne.className} text-[22px] font-bold text-white tracking-[-0.02em]`}>
          Delete Form?
        </h2>

        {/* Subtitle */}
        <p className={`${ibmPlexMono.className} text-[11px] text-white/30 tracking-[0.06em] mt-[8px] leading-[1.6]`}>
          This will remove{" "}
          <span style={{ color: '#FFFFFF', fontWeight: '600' }}>
            "{formTitle}"
          </span>{" "}
          and all its data from your dashboard.
        </p>

        {/* Warning Note */}
        <div className="mt-[16px] p-[12px_16px] bg-red-500/[0.06] border border-red-500/15 rounded-[10px] text-left">
          <p className={`${ibmPlexMono.className} text-[10px] text-red-500/70 tracking-[0.06em] leading-[1.5]`}>
            Note: Walrus blobs and Sui NFT are permanent and cannot be deleted from the blockchain. Only your local dashboard record will be removed.
          </p>
        </div>

        {/* BUTTON ROW */}
        <div className="flex gap-[10px] mt-[28px]">
          {/* Cancel Button */}
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className={`flex-1 bg-white/[0.04] border border-white/10 hover:bg-white/[0.08] hover:text-white rounded-full text-white/60 p-[12px] ${inter.className} text-[14px] font-semibold cursor-pointer transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none`}
          >
            Cancel
          </button>

          {/* Delete Button */}
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className={`flex-1 bg-red-500/15 border-[1.5px] border-red-500/40 hover:bg-red-500/25 hover:border-red-500/70 hover:shadow-[0_0_20px_rgba(239,68,68,0.2)] rounded-full text-red-500/95 p-[12px] ${inter.className} text-[14px] font-bold transition-all duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none`}
          >
            {isDeleting ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-[14px] h-[14px] rounded-full border-2 border-red-500/30 border-t-red-500/90 animate-spin-circle" />
                <span>Deleting...</span>
              </div>
            ) : (
              "Delete Form"
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
