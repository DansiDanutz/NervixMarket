'use client'

import { useEffect, useRef, useState } from 'react'

const SRC = '/media/nervix-space-film.mp4'
const POSTER = '/media/nervix-space-film.jpg'
const IN_VIEW = 0.5

/**
 * The 25-second launch film. It plays muted while at least half of it is on screen (never with reduced
 * motion) and pauses when scrolled away. A pause the visitor makes is respected: scrolling back does not
 * restart it. Sound follows the video element, so the native controls and the button never disagree.
 */
export function Film() {
  const video = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const v = video.current
    if (!v) return
    const onVolume = () => setMuted(v.muted)
    v.addEventListener('volumechange', onVolume)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => v.removeEventListener('volumechange', onVolume)

    let userPaused = false
    let autoPausing = false
    const onPause = () => { if (!autoPausing) userPaused = true; autoPausing = false }
    const onPlay = () => { userPaused = false }
    v.addEventListener('pause', onPause)
    v.addEventListener('play', onPlay)
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= IN_VIEW) {
        if (!userPaused && v.paused) v.play().catch(() => { /* autoplay refused: the controls still work */ })
      } else if (!v.paused) {
        autoPausing = true
        v.pause()
      }
    }, { threshold: [0, IN_VIEW] })
    io.observe(v)
    return () => {
      io.disconnect()
      v.removeEventListener('volumechange', onVolume)
      v.removeEventListener('pause', onPause)
      v.removeEventListener('play', onPlay)
    }
  }, [])

  const toggleSound = () => {
    const v = video.current
    if (!v) return
    v.muted = !v.muted
    if (!v.muted) v.play().catch(() => {})
  }

  return (
    <figure className="film">
      <div className="film-frame">
        <video ref={video} src={SRC} poster={POSTER} muted playsInline loop preload="metadata" controls
          aria-label="Nervix Space in 25 seconds: paste a link, your listing assembles, a payment lands wallet to wallet. Music only, no speech." />
      </div>
      <figcaption className="film-bar">
        <span>Nervix Space in 25 seconds · music, no narration</span>
        <button type="button" className="film-sound" onClick={toggleSound} data-sound="none">
          {muted ? 'Play with sound' : 'Mute film'}
        </button>
      </figcaption>
    </figure>
  )
}
