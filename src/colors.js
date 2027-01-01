export const COLOR_FIELDS = [
  ['born', 'New cells'],
  ['alive', 'Living cells'],
  ['trail', 'Trails'],
  ['background', 'Background'],
]

export const PRESETS = {
  Matrix: { born: '#d2fff2', alive: '#009632', trail: '#00501b', background: '#000000' },
  Ember: { born: '#fff1c9', alive: '#f2622e', trail: '#5c1a1b', background: '#120809' },
  Ocean: { born: '#e6fbff', alive: '#2f9be0', trail: '#123a66', background: '#050b16' },
  Violet: { born: '#ffe3f6', alive: '#b25cf0', trail: '#43206b', background: '#0d0716' },
  Mono: { born: '#ffffff', alive: '#a3a3a3', trail: '#383838', background: '#0a0a0a' },
  Paper: { born: '#d1442f', alive: '#2b2b2b', trail: '#d6cdbb', background: '#f5f0e6' },
}

const STORAGE_KEY = 'life-colors'

export function loadColors() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (COLOR_FIELDS.every(([key]) => /^#[0-9a-f]{6}$/i.test(saved?.[key]))) return saved
  } catch {
    // Storage can be blocked or hold something unreadable.
  }
  return PRESETS.Paper
}

export function saveColors(colors) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(colors))
  } catch {
    // Storage can be blocked; the colors still apply to this visit.
  }
}
