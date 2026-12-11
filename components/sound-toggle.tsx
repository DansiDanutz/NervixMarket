'use client'

import { useEffect, useState } from 'react'
import { SOUND_EVENT, setSoundEnabled, soundEnabled } from '@/lib/sound'

/** Header switch for interface sounds. Rendered off on the server; the stored choice applies after hydration. */
export function SoundToggle({ className }: { className?: string }) {
  const [on, setOn] = useState(false)

  useEffect(() => {
    setOn(soundEnabled())
    const sync = (e: Event) => setOn(Boolean((e as CustomEvent<boolean>).detail))
    window.addEventListener(SOUND_EVENT, sync)
    return () => window.removeEventListener(SOUND_EVENT, sync)
  }, [])

  return (
    <button type="button" className={className} aria-pressed={on} onClick={() => setSoundEnabled(!on)} title={on ? 'Sound on' : 'Sound off'}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H2v6h4l5 4V5z" />
        {on
          ? <><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M19 5a10 10 0 0 1 0 14" /></>
          : <><path d="m22 9-6 6" /><path d="m16 9 6 6" /></>}
      </svg>
      <span className="sr">{on ? 'Turn interface sounds off' : 'Turn interface sounds on'}</span>
    </button>
  )
}
