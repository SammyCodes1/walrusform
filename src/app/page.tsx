'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCurrentAccount } from '@mysten/dapp-kit'
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google'

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
})

export default function LandingPage() {
  const router = useRouter()
  const currentAccount = useCurrentAccount()

  // Field Types list
  const fieldTypes = [
    { icon: '📝', name: 'Short Text', desc: 'Simple input for names, titles, or quick text responses.' },
    { icon: '📄', name: 'Rich Text', desc: 'WYSIWYG editor supporting bold, lists, and links.' },
    { icon: '▼', name: 'Dropdown', desc: 'Single-select menus populated by customizable option arrays.' },
    { icon: '☑️', name: 'Checkboxes', desc: 'Multi-select row arrays with independent selection states.' },
    { icon: '⭐', name: 'Star Ratings', desc: 'Interactive star rows customizable from 1 to 10 points.' },
    { icon: '📸', name: 'Screenshots', desc: 'Secure image file uploads verified and stored on Walrus.' },
    { icon: '🎥', name: 'Video', desc: 'File uploads for MP4, WEBM, and MOV formats directly to storage nodes.' },
    { icon: '🔗', name: 'URLs', desc: 'Validated input elements for website addresses.' },
    { icon: '✅', name: 'Confirmation', desc: 'Required agreements, terms acceptances, and opt-ins.' },
    { icon: '📧', name: 'Email', desc: 'Standard input ensuring correct email formatting.' },
  ]

  // Use cases list
  const useCases = [
    { emoji: '🐛', title: 'Bug Reports', desc: 'Collect user bug logs, environments, and attachments like screenshots or video recordings.' },
    { emoji: '💡', title: 'Feature Requests', desc: 'Gather feedback, prioritize user ideas, and optimize roadmap planning.' },
    { emoji: '📋', title: 'Surveys', desc: 'Conduct customer, community, or governance opinion polls with instant CSV exports.' },
    { emoji: '🎓', title: 'Applications', desc: 'Process structured applications, profiles, or registration forms.' },
  ]

  return (
    <div className="min-h-screen bg-[#0A0A0F] text-[#F0F0FF] selection:bg-[#6C63FF]/30 overflow-hidden relative">
      {/* Dynamic styles block */}
      <style>{`
        .bg-grid {
          background-image: linear-gradient(to right, rgba(108, 99, 255, 0.04) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(108, 99, 255, 0.04) 1px, transparent 1px);
          background-size: 40px 40px;
        }
        @keyframes orb-float {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.2; }
          50% { transform: translate(-50%, -46%) scale(1.1); opacity: 0.4; }
        }
        .animate-orb {
          animation: orb-float 10s infinite ease-in-out;
        }
      `}</style>

      {/* Grid Overlay & Glowing Orb */}
      <div className="absolute inset-0 bg-grid pointer-events-none z-0" />
      <div className="absolute top-[20%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#6C63FF] rounded-full blur-[140px] opacity-30 animate-orb pointer-events-none z-0" />
      <div className="absolute top-[40%] right-[-10%] w-[350px] h-[350px] bg-[#00D4AA] rounded-full blur-[120px] opacity-10 pointer-events-none z-0" />

      {/* Main Content Area */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-12 md:py-24 flex flex-col gap-24 md:gap-36">
        
        {/* HERO SECTION */}
        <section className="flex flex-col items-center text-center gap-8 pt-12 md:pt-16 max-w-4xl mx-auto">
          {/* Built On Badge */}
          <div
            className={`${jetbrainsMono.className} text-xs font-bold tracking-widest text-[#00D4AA] bg-[#00D4AA]/10 border border-[#00D4AA]/20 px-3.5 py-1.5 rounded-full`}
          >
            {"BUILT ON WALRUS + SUI"}
          </div>

          {/* Headline */}
          <h1
            className={`${spaceGrotesk.className} text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-white leading-tight`}
          >
            Forms that live{' '}
            <span className="bg-gradient-to-r from-[#6C63FF] to-[#00D4AA] bg-clip-text text-transparent">
              forever
            </span>
          </h1>

          {/* Subheadline */}
          <p className="text-base sm:text-lg md:text-xl text-[#8585A8] max-w-2xl leading-relaxed">
            Create forms, collect responses, and store everything permanently on Walrus. 
            No servers, no vendor lock-in. You completely own your data.
          </p>

          {/* Call-to-Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-2 w-full sm:w-auto">
            <Link
              href="/builder"
              className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold bg-[#6C63FF] hover:bg-[#6C63FF]/90 text-white rounded-xl shadow-lg shadow-[#6C63FF]/10 active:scale-[0.99] transition-all cursor-pointer text-center"
            >
              Create Your First Form
            </Link>
            <Link
              href="/f/demo"
              className="w-full sm:w-auto px-8 py-3.5 text-sm font-bold bg-[#12121A] hover:bg-[#1A1A26] border border-zinc-800 hover:border-zinc-700 text-[#F0F0FF] rounded-xl active:scale-[0.99] transition-all cursor-pointer text-center"
            >
              View Demo Form
            </Link>
          </div>

          {/* Feature Pills */}
          <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
            <span className={`${jetbrainsMono.className} text-xs px-3.5 py-1.5 bg-[#12121A] border border-zinc-800/80 rounded-md text-[#8585A8] flex items-center gap-1.5`}>
              🐋 Walrus Storage
            </span>
            <span className={`${jetbrainsMono.className} text-xs px-3.5 py-1.5 bg-[#12121A] border border-zinc-800/80 rounded-md text-[#8585A8] flex items-center gap-1.5`}>
              ⛓️ Sui Blockchain
            </span>
            <span className={`${jetbrainsMono.className} text-xs px-3.5 py-1.5 bg-[#12121A] border border-zinc-800/80 rounded-md text-[#8585A8] flex items-center gap-1.5`}>
              ⚡ Tatum RPC
            </span>
          </div>
        </section>

        {/* FIELD TYPE SHOWCASE */}
        <section id="features" className="flex flex-col gap-12 scroll-mt-24">
          <div className="flex flex-col gap-2 max-w-lg">
            <span className={`${jetbrainsMono.className} text-xs font-bold tracking-widest text-[#6C63FF]`}>
              {"EVERY FIELD TYPE YOU NEED"}
            </span>
            <h2 className={`${spaceGrotesk.className} text-3xl md:text-4xl font-bold tracking-tight text-white`}>
              Equipped for any workflow.
            </h2>
            <p className="text-sm text-[#8585A8]">
              Decentralized inputs styled for ultimate clarity, including files and ratings.
            </p>
          </div>

          {/* Field Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {fieldTypes.map((item, idx) => (
              <div
                key={idx}
                className="bg-[#12121A] border border-zinc-900 rounded-xl p-5 hover:border-[#6C63FF] hover:shadow-lg hover:shadow-[#6C63FF]/5 hover:-translate-y-0.5 transition-all duration-200 flex flex-col gap-2"
              >
                <span className="text-3xl mb-1">{item.icon}</span>
                <h3 className={`${spaceGrotesk.className} text-sm font-bold text-white`}>
                  {item.name}
                </h3>
                <p className="text-xs text-[#8585A8] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="flex flex-col gap-12 scroll-mt-24">
          <div className="flex flex-col gap-2 max-w-lg">
            <span className={`${jetbrainsMono.className} text-xs font-bold tracking-widest text-[#00D4AA]`}>
              {"DECENTRALIZED DATA FLOW"}
            </span>
            <h2 className={`${spaceGrotesk.className} text-3xl md:text-4xl font-bold tracking-tight text-white`}>
              How WalrusForm Works.
            </h2>
            <p className="text-sm text-[#8585A8]">
              No servers are used: schemas and responses live directly on decentralized storage nodes.
            </p>
          </div>

          {/* Steps Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Step 1 */}
            <div className="flex flex-col gap-4 bg-[#12121A] border border-zinc-900 rounded-2xl p-6 relative">
              <span className={`${jetbrainsMono.className} text-3xl font-extrabold text-[#6C63FF]/20 absolute top-4 right-6`}>
                01
              </span>
              <div className="w-10 h-10 rounded-lg bg-[#6C63FF]/10 flex items-center justify-center text-xl">
                🛠️
              </div>
              <h3 className={`${spaceGrotesk.className} text-lg font-bold text-white mt-2`}>
                1. Build Form
              </h3>
              <p className="text-xs sm:text-sm text-[#8585A8] leading-relaxed">
                Drag and drop your custom fields in our builder. Set required properties, custom placeholders, and branding.
              </p>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col gap-4 bg-[#12121A] border border-zinc-900 rounded-2xl p-6 relative">
              <span className={`${jetbrainsMono.className} text-3xl font-extrabold text-[#00D4AA]/20 absolute top-4 right-6`}>
                02
              </span>
              <div className="w-10 h-10 rounded-lg bg-[#00D4AA]/10 flex items-center justify-center text-xl">
                🔗
              </div>
              <h3 className={`${spaceGrotesk.className} text-lg font-bold text-white mt-2`}>
                2. Share & Collect
              </h3>
              <p className="text-xs sm:text-sm text-[#8585A8] leading-relaxed">
                Publishing registers the form on Sui and uploads its schema to Walrus, generating a permanent link for users to submit data.
              </p>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col gap-4 bg-[#12121A] border border-zinc-900 rounded-2xl p-6 relative">
              <span className={`${jetbrainsMono.className} text-3xl font-extrabold text-[#FFD700]/20 absolute top-4 right-6`}>
                03
              </span>
              <div className="w-10 h-10 rounded-lg bg-[#FFD700]/10 flex items-center justify-center text-xl">
                📊
              </div>
              <h3 className={`${spaceGrotesk.className} text-lg font-bold text-white mt-2`}>
                3. Manage Submissions
              </h3>
              <p className="text-xs sm:text-sm text-[#8585A8] leading-relaxed">
                Unlock dashboard capabilities to track submission records, write administrative notes, prioritize tasks, and export CSV/JSON.
              </p>
            </div>
          </div>
        </section>

        {/* USE CASES */}
        <section id="use-cases" className="flex flex-col gap-12 scroll-mt-24">
          <div className="flex flex-col gap-2 max-w-lg">
            <span className={`${jetbrainsMono.className} text-xs font-bold tracking-widest text-[#FFD700]`}>
              {"VERSATILITY AND FLEXIBILITY"}
            </span>
            <h2 className={`${spaceGrotesk.className} text-3xl md:text-4xl font-bold tracking-tight text-white`}>
              Tailored for every use case.
            </h2>
            <p className="text-sm text-[#8585A8]">
              Collect feedback, gather surveys, or process application documents with ease.
            </p>
          </div>

          {/* Use Case Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {useCases.map((uc, index) => (
              <div
                key={index}
                className="bg-[#12121A]/80 border border-zinc-900/60 p-6 rounded-2xl flex flex-col gap-3 shadow-xl hover:-translate-y-1 hover:border-[#00D4AA] transition-all duration-200"
              >
                <span className="text-3xl">{uc.emoji}</span>
                <h3 className={`${spaceGrotesk.className} text-base font-bold text-white`}>
                  {uc.title}
                </h3>
                <p className="text-xs text-[#8585A8] leading-relaxed">
                  {uc.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-zinc-900 pt-8 mt-12 flex flex-col md:flex-row md:items-center justify-between gap-6 text-[#8585A8]">
          <div className="flex flex-col gap-1.5 text-xs md:text-sm">
            <span className="font-bold text-zinc-300">Built for Tatum × Walrus Hackathon 2026</span>
            <p className="text-[11px] text-zinc-650">All data stored permanently on Walrus decentralized storage network.</p>
          </div>

          {/* Social and Links */}
          <div className="flex items-center gap-6 text-xs md:text-sm font-semibold">
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://x.com/Sammy_Cryptguy"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              Twitter
            </a>
          </div>
        </footer>

      </div>
    </div>
  )
}
