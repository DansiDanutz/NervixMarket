import { DM_Mono, Manrope } from 'next/font/google'

/** NervixPay's families, self-hosted by next/font (no request to Google at runtime, CSP font-src 'self' holds). */
export const display = Manrope({ subsets: ['latin'], weight: ['500', '600', '700', '800'], display: 'swap', variable: '--font-display' })
export const body = Manrope({ subsets: ['latin'], weight: ['400', '500', '600', '700'], display: 'swap', variable: '--font-body' })
export const mono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'], display: 'swap', variable: '--font-mono' })
