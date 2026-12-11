/**
 * Interface sound effects, synthesised with the Web Audio API: no audio files, no voices.
 * Off by default; the visitor turns them on in the header and the choice is remembered on this device.
 */
export type Cue = 'hover' | 'tap' | 'select' | 'success' | 'open'

const STORAGE_KEY = 'nervix-sound'
const MASTER_GAIN = 0.22
const HOVER_GAP_MS = 70
export const SOUND_EVENT = 'nervix-sound-change'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let lastHover = 0

export function soundEnabled(): boolean {
  try { return window.localStorage.getItem(STORAGE_KEY) === 'on' } catch { return false }
}

export function setSoundEnabled(on: boolean): void {
  try { window.localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off') } catch { /* private mode: the toggle still works for this visit */ }
  enabledThisVisit = on
  window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: on }))
  if (on) { ensureContext(); play('success') }
}

let enabledThisVisit: boolean | null = null
const isOn = () => enabledThisVisit ?? soundEnabled()

function ensureContext(): AudioContext | null {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => { /* resumes on the next user gesture */ }); return ctx }
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  ctx = new Ctor()
  const comp = ctx.createDynamicsCompressor()
  master = ctx.createGain()
  master.gain.value = MASTER_GAIN
  master.connect(comp).connect(ctx.destination)
  return ctx
}

/** One enveloped oscillator note. */
function tone(c: AudioContext, out: AudioNode, { type, from, to, start, dur, peak }: { type: OscillatorType; from: number; to: number; start: number; dur: number; peak: number }) {
  const osc = c.createOscillator()
  const env = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(to, start + dur)
  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(peak, start + 0.008)
  env.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(env).connect(out)
  osc.start(start)
  osc.stop(start + dur + 0.02)
}

/** A short band-passed noise burst: the "air" in a whoosh. */
function air(c: AudioContext, out: AudioNode, start: number, dur: number, peak: number) {
  const len = Math.floor(c.sampleRate * dur)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = c.createBufferSource()
  const band = c.createBiquadFilter()
  const env = c.createGain()
  src.buffer = buf
  band.type = 'bandpass'
  band.frequency.setValueAtTime(600, start)
  band.frequency.exponentialRampToValueAtTime(3200, start + dur)
  band.Q.value = 0.9
  env.gain.value = peak
  src.connect(band).connect(env).connect(out)
  src.start(start)
}

export function play(cue: Cue): void {
  if (!isOn()) return
  const c = ensureContext()
  // A context created outside a user gesture starts suspended with a frozen clock: queued cues would all fire
  // at once on the first click. Skip until it is running.
  if (!c || !master || c.state !== 'running') return
  const now = c.currentTime
  if (cue === 'hover') {
    const t = performance.now()
    if (t - lastHover < HOVER_GAP_MS) return
    lastHover = t
    tone(c, master, { type: 'sine', from: 1320, to: 1760, start: now, dur: 0.05, peak: 0.08 })
    return
  }
  if (cue === 'tap') {
    tone(c, master, { type: 'triangle', from: 640, to: 300, start: now, dur: 0.11, peak: 0.35 })
    return
  }
  if (cue === 'select') {
    tone(c, master, { type: 'sine', from: 660, to: 660, start: now, dur: 0.12, peak: 0.25 })
    tone(c, master, { type: 'sine', from: 990, to: 990, start: now + 0.06, dur: 0.16, peak: 0.22 })
    return
  }
  if (cue === 'open') {
    air(c, master, now, 0.35, 0.18)
    tone(c, master, { type: 'sine', from: 220, to: 440, start: now, dur: 0.3, peak: 0.12 })
    return
  }
  // success: a bright C-major arpeggio, the "payment landed" chime.
  ;[1046.5, 1318.5, 1568].forEach((f, i) => tone(c, master!, { type: 'sine', from: f, to: f, start: now + i * 0.07, dur: 0.45, peak: 0.22 }))
}
