'use client'

import { useEffect } from 'react'
import { play } from '@/lib/sound'

const TILT_SELECTOR = '[data-tilt]'
const REVEAL_SELECTOR = '[data-reveal]'
const HOVER_SELECTOR = 'a, button, summary, [data-tilt]'
const SELECT_SELECTOR = '.chips a, [data-sound="select"]'
const MAX_TILT_DEG = 7
const REVEAL_MARGIN = '0px 0px -8% 0px'

/** Pointer-driven 3D tilt: writes CSS variables, the stylesheet does the transform and glare. */
function bindTilt(): () => void {
  let active: HTMLElement | null = null
  // The untransformed box of the active card, measured once on entry: the tilt itself must not move the target.
  let box: DOMRect | null = null
  const reset = (el: HTMLElement) => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); el.removeAttribute('data-tilting') }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const el = (e.target as Element | null)?.closest<HTMLElement>(TILT_SELECTOR) ?? null
    if (active && active !== el) reset(active)
    if (el !== active) box = el ? el.getBoundingClientRect() : null
    active = el
    if (!el || !box) return
    const r = box
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    el.style.setProperty('--rx', `${((0.5 - py) * MAX_TILT_DEG).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((px - 0.5) * MAX_TILT_DEG).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`)
    el.setAttribute('data-tilting', '')
  }
  const onLeave = () => { if (active) reset(active); active = null; box = null }
  const onScroll = () => { box = active ? null : box; if (active) { reset(active); active = null } }
  document.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  window.addEventListener('scroll', onScroll, { passive: true })
  return () => {
    document.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    window.removeEventListener('scroll', onScroll)
  }
}

/** Scroll reveal. Content is visible without JavaScript: the hidden start state needs html.motion. */
function bindReveal(): () => void {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.setAttribute('data-in', '')
      io.unobserve(entry.target)
    }
  }, { rootMargin: REVEAL_MARGIN })
  const observe = () => document.querySelectorAll(`${REVEAL_SELECTOR}:not([data-in])`).forEach((el) => io.observe(el))
  // Anything already on screen is marked shown before html.motion applies, so it never flashes hidden.
  document.querySelectorAll(REVEAL_SELECTOR).forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight) el.setAttribute('data-in', '') })
  observe()
  // Client navigations (filters, paging) swap content in: watch for new reveal targets.
  const mo = new MutationObserver((records) => { if (records.some((m) => m.addedNodes.length > 0)) observe() })
  mo.observe(document.body, { childList: true, subtree: true })
  return () => { io.disconnect(); mo.disconnect() }
}

function bindSounds(): () => void {
  let lastHoverEl: Element | null = null
  const onOver = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const el = (e.target as Element | null)?.closest(HOVER_SELECTOR) ?? null
    if (el && el !== lastHoverEl) play('hover')
    lastHoverEl = el
  }
  const onClick = (e: MouseEvent) => {
    const el = (e.target as Element | null)?.closest('a, button, summary')
    if (!el || el.closest('[aria-pressed], [data-sound="none"]')) return
    if (el.matches(SELECT_SELECTOR) || el.closest('[aria-label="What brings you here"]')) play('select')
    else if (el.matches('summary')) play('open')
    else play('tap')
  }
  const onSubmit = (e: SubmitEvent) => { if (!(e.target as Element | null)?.closest('[data-sound="manual"]')) play('success') }
  document.addEventListener('pointerover', onOver, { passive: true })
  document.addEventListener('click', onClick, { capture: true })
  document.addEventListener('submit', onSubmit, { capture: true })
  return () => {
    document.removeEventListener('pointerover', onOver)
    document.removeEventListener('click', onClick, { capture: true })
    document.removeEventListener('submit', onSubmit, { capture: true })
  }
}

/** Site-wide motion and sound behaviour, mounted once in the root layout. Renders nothing. */
export function MotionLayer() {
  useEffect(() => {
    const unbindSounds = bindSounds()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return unbindSounds
    const root = document.documentElement
    const unbindReveal = bindReveal()
    root.classList.add('motion')
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const unbindTilt = fine ? bindTilt() : () => {}
    return () => { unbindSounds(); unbindTilt(); unbindReveal(); root.classList.remove('motion') }
  }, [])
  return null
}
