import { useEffect, useRef } from 'react'
import MatrixRain from './MatrixRain.jsx'

export default function App() {
  const revealRef = useRef(null)

  const revealAt = (x, y) => {
    const el = revealRef.current
    el.style.setProperty('--x', `${x}px`)
    el.style.setProperty('--y', `${y}px`)
    el.classList.add('lit')
  }
  const hide = () => revealRef.current.classList.remove('lit')

  useEffect(() => {
    const onMove = (e) => revealAt(e.clientX, e.clientY)
    // Touch pointers "leave" on every finger lift; keep the last spot lit for them.
    const onLeave = (e) => e.pointerType === 'mouse' && hide()
    const root = document.documentElement

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerdown', onMove)
    root.addEventListener('pointerleave', onLeave)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onMove)
      root.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  const onLinkFocus = (e) => {
    if (!e.target.matches(':focus-visible')) return
    const { left, top, width, height } = e.target.getBoundingClientRect()
    revealAt(left + width / 2, top + height / 2)
  }

  return (
    <>
      <MatrixRain />
      <main ref={revealRef} className="reveal">
        <h1>
          <a href="mailto:contact@spoelstra.dev" onFocus={onLinkFocus} onBlur={hide}>
            Chris Spoelstra
          </a>
        </h1>
        <a className="github" href="https://github.com/cspoelstra" onFocus={onLinkFocus} onBlur={hide}>
          Github
        </a>
      </main>
    </>
  )
}
