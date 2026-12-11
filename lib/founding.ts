import type { Listing } from './listing'

/** DansLab's own projects: the first members of the network. Facts come from the projects' own
 *  sites; nothing here claims numbers or a status that isn't public. */
const base = {
  status: 'active' as const, owner_email: '', orders: [], founding: true, edit_token_hash: '', ip_hash: '',
  created_at: '2026-11-01T00:00:00.000Z', logo: '', contact: '', pay_link: '', pay_mode: '' as const, featured_until: null,
}

export const FOUNDING: Listing[] = [
  {
    ...base, id: 'founding-nervixpay', slug: 'nervixpay', name: 'NervixPay',
    tagline: 'Accept crypto payments as easily as a QR code.',
    description: 'Non-custodial crypto checkout for merchants and AI agents. Customers pay from their own wallet straight to yours; every payment is verified on-chain and NervixPay never touches the funds. USDC and USDT on Polygon, Ethereum and BNB Chain, payment links, pay buttons, a REST API with signed webhooks, and expiring keys for agents. Every seller in Nervix Space can take payments and subscriptions with it, and Featured spots are paid with it.',
    category: 'tools', offer: 'use', price: '0.2% per payment, capped at $2', website: 'https://nervixpay.live',
  },
  {
    ...base, id: 'founding-zmarty', slug: 'zmarty', name: 'Zmarty',
    tagline: 'An AI trading companion: a team of agents watching the markets.',
    description: 'Not just a chatbot: a team of specialised AI agents that analyse the markets around the clock and explain what they see, in a WhatsApp-style chat with voice. The more you talk to it, the better it knows your trading style.',
    category: 'trading', offer: 'use', price: '', website: 'https://zmarty.me',
  },
  {
    ...base, id: 'founding-nervix-world', slug: 'nervix-world', name: 'Nervix World',
    tagline: 'A 3D city where you meet merchants and their AI employees.',
    description: 'A persistent browser 3D city built Blender-first. Walk in as your own character, enter a merchant\'s property, talk to that merchant\'s AI employee, browse its products and chat with other players. Purchases run through NervixPay. The public demo is a playable merchant city slice with payments switched off. Open source under AGPL-3.0.',
    category: 'apps', offer: 'use', price: 'Free demo', website: 'https://world.nervixpay.live',
  },
  {
    ...base, id: 'founding-openplayers', slug: 'openplayers', name: 'OpenPlayers',
    tagline: 'Community poker, demo games and club tools, free in Play Money.',
    description: 'The hosted platform for OpenPoker, open-source poker, slots and club software. Play every format in Play Money with no real money, join organizer clubs, or run your own: organizers get tables, tournaments and isolated chip balances, and creators build Marketplace plugins and get paid directly through NervixPay. Open source under AGPL-3.0.',
    category: 'apps', offer: 'use', price: 'Free: Play Money', website: 'https://openplayers.live',
  },
  {
    ...base, id: 'founding-fake-real', slug: 'fake-real', name: 'Fake / Real',
    tagline: 'Paste a link, get REAL or FAKE with the sources.',
    description: 'A fact-check tool for public articles, posts and websites, powered by the JEV evidence engine. It reads the page, extracts the factual claims, searches outside sources and compares them. Every result explains why, and when there is not enough evidence it says so. Three free checks a day, no account needed, in English and Romanian.',
    category: 'tools', offer: 'use', price: 'Free: 3 checks a day', website: 'https://fake-real.live',
  },
  {
    ...base, id: 'founding-phoneexplorer', slug: 'phoneexplorer', name: 'PhoneExplorer',
    tagline: 'Your phone, on your Mac. Live, and testable by AI agents.',
    description: 'A 60 fps mirror of your phone on your Mac that you can click, scroll and type into, with first frame in under a second. Desktop mode turns the phone into a 1920×1080 computer with windows, hover and right-click menus. MCP tools let Claude, Codex or any MCP agent read the screen as named elements, tap by text, run whole test flows and save screenshots as evidence when a step fails. Free and open source under MIT.',
    category: 'tools', offer: 'use', price: 'Free, open source', website: 'https://phoneexplorerapp.vercel.app',
  },
]
