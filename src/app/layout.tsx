import type { Metadata } from 'next'
import { Syne, Inter, IBM_Plex_Mono } from 'next/font/google'
import './globals.css'
import dynamic from 'next/dynamic'
const Providers = dynamic(() => import('@/providers/Providers'), { ssr: false })

const syne = Syne({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-syne',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
})

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'WalrusForm',
  description: 'Decentralized forms stored permanently on Walrus',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`
        ${syne.variable}
        ${inter.variable}
        ${ibmPlexMono.variable}
      `}
    >
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
