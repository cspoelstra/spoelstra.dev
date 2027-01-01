import { useEffect, useRef, useState } from 'react'
import ColorPanel from './ColorPanel.jsx'
import { loadColors, saveColors } from './colors.js'
import Life from './Life.jsx'

export default function App() {
  const controlsRef = useRef(null)
  const [running, setRunning] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  const [colors, setColors] = useState(loadColors)
  const [showColors, setShowColors] = useState(false)

  useEffect(() => {
    document.documentElement.style.setProperty('--background', colors.background)
    document.querySelector('meta[name="theme-color"]').content = colors.background
  }, [colors])

  const changeColors = (next) => {
    setColors(next)
    saveColors(next)
  }

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code !== 'Space' || e.repeat || e.target.closest('button, input')) return
      e.preventDefault()
      setRunning((value) => !value)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <Life running={running} colors={colors} controlsRef={controlsRef} />
      {showColors && <ColorPanel colors={colors} onChange={changeColors} />}
      <div className="controls" role="group" aria-label="Game of life">
        <button onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Play'}</button>
        <button onClick={() => controlsRef.current?.randomize()}>Random</button>
        <button onClick={() => controlsRef.current?.clear()}>Clear</button>
        <button
          aria-expanded={showColors}
          aria-controls="colors"
          onClick={() => setShowColors(!showColors)}
        >
          Colors
        </button>
      </div>
    </>
  )
}
