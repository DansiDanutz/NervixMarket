import { createHmac, timingSafeEqual } from 'node:crypto'

/** NervixPay integration for Nervix Space's own revenue: "Featured" is one shared NervixPay payment
 *  link (10 USD, USDT/USDC). Each checkout carries the listing id as `ref`; NervixPay's signed
 *  `payment.paid` webhook returns it as `customerReference`, and that is what features the listing.
 *  Nothing here holds or moves funds: the payer's wallet pays Dan's wallet directly, NervixPay verifies
 *  it on-chain. (Sellers' own sales go to their own NervixPay links, never through here.) */

import { FEATURE_USD, listingUsd } from './listing'
export { FEATURE_USD, listingUsd }
export const ACCEPTED_TOKENS = ['USDT', 'USDC'] as const
const REPLAY_WINDOW_S = 5 * 60

const parseFeatureDays = () => {
  const n = Number(process.env.FEATURE_DAYS || process.env.MEMBERSHIP_DAYS || 30)
  return Number.isInteger(n) && n >= 1 && n <= 3660 ? n : 30
}

export interface NervixPayConfig {
  base: string
  linkId: string
  listingLinkId?: string
  secret: string
  featureDays: number
  listingUsd?: number
}

export const config = (): NervixPayConfig => ({
  base: (process.env.NERVIXPAY_BASE_URL || 'https://nervixpay.live').replace(/\/$/, ''),
  linkId: process.env.NERVIXPAY_LINK_ID || '',
  listingLinkId: process.env.NERVIXPAY_LISTING_LINK_ID || '',
  secret: process.env.NERVIXPAY_WEBHOOK_SECRET || '',
  featureDays: parseFeatureDays(),
  listingUsd: listingUsd(),
})

/** The hosted Featured checkout for one listing. */
export function checkoutUrl(listingId: string, email?: string, c: NervixPayConfig = config()): string | null {
  if (!c.linkId) return null
  const u = new URL(`${c.base}/l/${encodeURIComponent(c.linkId)}`)
  u.searchParams.set('ref', listingId)
  if (email) u.searchParams.set('email', email)
  return u.toString()
}

/** The hosted Standard Listing ($19 one-time) checkout for listings submitted after Genesis 200 fills. */
export function listingCheckoutUrl(listingId: string, email?: string, c: NervixPayConfig = config()): string | null {
  if (!c.listingLinkId) return null
  const u = new URL(`${c.base}/l/${encodeURIComponent(c.listingLinkId)}`)
  u.searchParams.set('ref', listingId)
  if (email) u.searchParams.set('email', email)
  return u.toString()
}

// Authenticate routing metadata before using either the shared or featured signing key.
export function verifySignature(event: string | null, delivery: string | null, secret: string, header: string | null, rawBody: string, nowS = Math.floor(Date.now() / 1000)): boolean {
  if (!secret || !header || header.length > 4096 || event !== 'payment.paid' || !delivery || !/^[a-zA-Z0-9_-]{1,128}$/.test(delivery)) return false
  const parts = header.split(',').map(part => part.trim())
  const timestamps = parts.filter(part => part.startsWith('t='))
  if (timestamps.length !== 1 || !/^t=[0-9]+$/.test(timestamps[0])) return false
  const t = Number(timestamps[0].slice(2))
  if (!Number.isSafeInteger(t) || Math.abs(nowS - t) > REPLAY_WINDOW_S) return false
  const expected = createHmac('sha256', secret).update(`${t}.${event}.${delivery}.${rawBody}`).digest()
  return parts.some(part => /^v2=[a-fA-F0-9]{64}$/.test(part) && timingSafeEqual(Buffer.from(part.slice(3), 'hex'), expected))
}

export interface PaidEvent {
  event: string
  orderId: string
  paymentLinkId: string | null
  currencyToken: string
  network: string
  amountReceived: string
  transactionId: string
  paidAt: string
  customerReference: string | null
  customerEmail: string | null
}

/** Is this payment a Featured spot? Returns why not, or null when it counts. */
export function featureProblem(e: PaidEvent, c: NervixPayConfig = config()): string | null {
  if (e.event !== 'payment.paid') return 'not a payment'
  if (typeof e.orderId !== 'string' || !e.orderId.trim()) return 'missing order id'
  if (!c.linkId || e.paymentLinkId !== c.linkId) return 'another payment link'
  if (!ACCEPTED_TOKENS.includes(e.currencyToken as (typeof ACCEPTED_TOKENS)[number])) return `paid in ${e.currencyToken}`
  // NervixPay randomises the last decimals of the payable amount; anything below 9.99 is short.
  if (!(Number(e.amountReceived) >= FEATURE_USD - 0.01)) return `amount ${e.amountReceived} is below ${FEATURE_USD}`
  if (typeof e.customerReference !== 'string' || !e.customerReference.trim()) return 'no listing reference'
  return null
}

/** Is this payment a Standard Listing activation (#201+)? Returns why not, or null when it counts. */
export function listingProblem(e: PaidEvent, c: NervixPayConfig = config()): string | null {
  const price = c.listingUsd ?? listingUsd()
  if (e.event !== 'payment.paid') return 'not a payment'
  if (typeof e.orderId !== 'string' || !e.orderId.trim()) return 'missing order id'
  if (!c.listingLinkId || e.paymentLinkId !== c.listingLinkId) return 'another payment link'
  if (!ACCEPTED_TOKENS.includes(e.currencyToken as (typeof ACCEPTED_TOKENS)[number])) return `paid in ${e.currencyToken}`
  if (!(Number(e.amountReceived) >= price - 0.01)) return `amount ${e.amountReceived} is below ${price}`
  if (typeof e.customerReference !== 'string' || !e.customerReference.trim()) return 'no listing reference'
  return null
}

/** A paid Featured spot extends from today, or from the current end date if it hasn't run out. */
export function extendUntil(current: string | null, days: number, now = Date.now()): string {
  const from = current && Date.parse(current) > now ? Date.parse(current) : now
  return new Date(from + days * 86_400_000).toISOString()
}
