'use client'

import { useEffect, useRef, useState } from 'react'

const SRC = '/media/nervix-space-film.mp4'
const POSTER = '/media/nervix-space-film.jpg'
const IN_VIEW = 0.5

/**
 * The 25-second launch film. It plays muted while at least half of it is on screen (never with reduced
 * motion), pauses when scrolled away, and the visitor can unmute or use the native controls.
 */
export function Film() {
  const video = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const v = video.current
    if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= IN_VIEW) v.play().catch(() => { /* autoplay refused: the controls still work */ })
      else v.pause()
    }, { threshold: [0, IN_VIEW] })
    io.observe(v)
    return () => io.disconnect()
  }, [])

  const toggleSound = () => {
    const v = video.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
    if (!v.muted) v.play().catch(() => {})
  }

  return (
    <div className="film" data-tilt-off>
      <video ref={video} src={SRC} poster={POSTER} muted playsInline loop preload="metadata" controls
        aria-label="Nervix Space in 25 seconds: paste a link, your listing assembles, a payment lands wallet to wallet" />
      <button type="button" className="film-sound" onClick={toggleSound} aria-pressed={!muted}>
        {muted ? 'Play with sound' : 'Mute film'}
      </button>
    </div>
  )
}
