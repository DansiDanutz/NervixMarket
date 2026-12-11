/** NervixPay's starfield, rendered on the server: positions come from a fixed seed so markup is identical on every render. */
const STAR_COUNT = 90
const FALLING_COUNT = 3
const SEED = 20261211

function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

const pct = (n: number) => `${(n * 100).toFixed(2)}%`

type Star = Readonly<{ top: string; left: string; size: string; delay: string }>
type Falling = Readonly<{ top: string; left: string; delay: string }>

function buildSky(): { stars: readonly Star[]; falling: readonly Falling[] } {
  const rand = seeded(SEED)
  const stars = Array.from({ length: STAR_COUNT }, () => {
    const size = rand() < 0.85 ? 1 + rand() : 2 + rand()
    return { top: pct(rand()), left: pct(rand()), size: `${size.toFixed(2)}px`, delay: `${(rand() * 5).toFixed(2)}s` }
  })
  const falling = Array.from({ length: FALLING_COUNT }, (_, i) => ({
    top: pct(rand() * 0.4), left: pct(0.35 + rand() * 0.6), delay: `${(i * 4.6 + rand() * 2).toFixed(2)}s`,
  }))
  return { stars, falling }
}

const SKY = buildSky()

export function Starfield() {
  return (
    <div className="starfield" aria-hidden="true">
      {SKY.stars.map((s, i) => (
        <span key={i} className="star" style={{ top: s.top, left: s.left, width: s.size, height: s.size, animationDelay: s.delay }} />
      ))}
      {SKY.falling.map((f, i) => (
        <span key={`f${i}`} className="falling-star" style={{ top: f.top, left: f.left, animationDelay: f.delay }} />
      ))}
    </div>
  )
}
