import { describe, expect, it } from 'vitest'
import { FOUNDING } from '@/lib/founding'
import { CATEGORIES } from '@/lib/listing'

/** The listing form's tagline limit (lib/listing.ts LIMITS). */
const TAGLINE_MAX = 90

describe('founding projects', () => {
  it('lists exactly the DansLab projects shown on the home page', () => {
    expect(FOUNDING.map((f) => f.slug)).toEqual(['nervixpay', 'zmarty', 'nervix-world', 'openplayers', 'fake-real', 'phoneexplorer'])
  })

  it('gives every founding project a valid category, an https site and a short tagline', () => {
    for (const f of FOUNDING) {
      expect(CATEGORIES.map((c) => c.id)).toContain(f.category)
      expect(f.website.startsWith('https://')).toBe(true)
      expect(f.tagline.length).toBeLessThanOrEqual(TAGLINE_MAX)
      expect(f.status).toBe('active')
    }
  })
})
