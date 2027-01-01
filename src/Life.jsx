import { useEffect, useRef } from 'react'
import initLife from './life.wasm?init'

const CELL = 10
const STEP_MS = 1000 / 15
const SPRINKLE_EVERY = 60

const toBgr = (hex) => {
  const rgb = parseInt(hex.slice(1), 16)
  return ((rgb & 0xff) << 16) | (rgb & 0xff00) | (rgb >> 16)
}

export default function Life({ running, colors, controlsRef }) {
  const canvasRef = useRef(null)
  const runningRef = useRef(running)
  const colorsRef = useRef(colors)

  useEffect(() => {
    runningRef.current = running
  }, [running])

  useEffect(() => {
    colorsRef.current = colors
    controlsRef.current?.setColors(colors)
  }, [colors, controlsRef])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const abort = new AbortController()
    const { signal } = abort
    let raf

    const start = ({ exports: life }) => {
      if (signal.aborted) return

      let last = 0
      let generation = 0
      let dirty = true
      let stroke = null
      // Only an untouched random board gets topped up; drawings are left alone.
      let sprinkling = true

      const resize = () => {
        canvas.width = Math.min(Math.ceil(window.innerWidth / CELL), life.max_width())
        canvas.height = Math.min(Math.ceil(window.innerHeight / CELL), life.max_height())
        canvas.style.width = `${canvas.width * CELL}px`
        canvas.style.height = `${canvas.height * CELL}px`
        life.resize(canvas.width, canvas.height)
        dirty = true
      }

      const randomize = () => {
        life.randomize()
        sprinkling = true
        dirty = true
      }

      const clear = () => {
        life.clear()
        sprinkling = false
        dirty = true
      }

      const setColors = ({ background, trail, alive, born }) => {
        life.set_colors(toBgr(background), toBgr(trail), toBgr(alive), toBgr(born))
        dirty = true
      }

      const cellAt = (e) => [Math.floor(e.clientX / CELL), Math.floor(e.clientY / CELL)]

      const drawTo = (x, y) => {
        life.line(stroke.x, stroke.y, x, y, stroke.alive)
        stroke.x = x
        stroke.y = y
        dirty = true
      }

      const onDown = (e) => {
        if (stroke || e.button !== 0) return
        canvas.setPointerCapture(e.pointerId)
        const [x, y] = cellAt(e)
        const erase = !runningRef.current && life.get(x, y)
        stroke = { id: e.pointerId, x, y, alive: erase ? 0 : 1 }
        sprinkling = false
        drawTo(x, y)
      }
      const onMove = (e) => {
        if (stroke?.id !== e.pointerId) return
        const events = e.getCoalescedEvents?.() ?? []
        for (const point of events.length ? events : [e]) drawTo(...cellAt(point))
      }
      const onUp = (e) => {
        if (stroke?.id === e.pointerId) stroke = null
      }

      const loop = (now) => {
        raf = requestAnimationFrame(loop)
        if (runningRef.current && !stroke && now - last >= STEP_MS - 2) {
          last = now
          life.step()
          if (sprinkling && ++generation % SPRINKLE_EVERY === 0) life.sprinkle()
          dirty = true
        }
        if (!dirty) return
        dirty = false
        const { width, height } = canvas
        const pixels = new Uint8ClampedArray(life.memory.buffer, life.render(), width * height * 4)
        ctx.putImageData(new ImageData(pixels, width, height), 0, 0)
      }

      life.seed(crypto.getRandomValues(new Uint32Array(1))[0])
      setColors(colorsRef.current)
      resize()
      randomize()
      controlsRef.current = { randomize, clear, setColors }

      window.addEventListener('resize', resize, { signal })
      canvas.addEventListener('pointerdown', onDown, { signal })
      canvas.addEventListener('pointermove', onMove, { signal })
      canvas.addEventListener('pointerup', onUp, { signal })
      canvas.addEventListener('pointercancel', onUp, { signal })
      raf = requestAnimationFrame(loop)
    }

    initLife().then(start).catch((error) => console.error('Could not start the game of life', error))

    return () => {
      abort.abort()
      cancelAnimationFrame(raf)
      controlsRef.current = null
    }
  }, [controlsRef])

  return (
    <div className="life" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}
