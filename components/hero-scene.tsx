'use client'

import { useEffect, useRef } from 'react'
import { buildScene, type SceneHandle } from './hero-scene/build'

/** Max device pixel ratio: sharp on retina without paying for 3x fill rate. */
const MAX_DPR = 1.75

function webglAvailable(): boolean {
  try {
    // three r163+ needs WebGL2. Release the probe context at once so it never counts against the browser's limit.
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  } catch {
    return false
  }
}

/**
 * The home hero's 3D Nervix planet. three.js loads only here, after first paint, so the page reads
 * at once. With reduced motion it draws one still frame; without WebGL it renders nothing and the
 * CSS atmosphere stays the backdrop.
 */
export function HeroScene() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el || !webglAvailable()) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let handle: SceneHandle | null = null
    let cancelled = false

    import('three')
      .then((THREE) => {
        if (cancelled) return
        handle = buildScene(THREE, el, { still, maxDpr: MAX_DPR })
        el.dataset.ready = 'true'
      })
      .catch((e: unknown) => {
        // The page works without the scene; keep the reason for debugging.
        console.warn('hero scene unavailable', e)
      })

    return () => {
      cancelled = true
      handle?.dispose()
    }
  }, [])

  return <div ref={host} className="hero-scene" aria-hidden="true" />
}
