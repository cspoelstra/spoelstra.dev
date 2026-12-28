import { useEffect, useRef } from 'react'

const GLYPHS = [...'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789:.=*+-<>']
const CELL = 18
const SHADES = 16
const FRAME_MS = 1000 / 30

const randomInt = (n) => Math.floor(Math.random() * n)

// One row per shade: row 0 is the bright head, later rows fade out along the trail.
function createAtlas(size) {
  const atlas = document.createElement('canvas')
  atlas.width = GLYPHS.length * size
  atlas.height = SHADES * size
  const ctx = atlas.getContext('2d')
  ctx.font = `${Math.round(size * 0.85)}px monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let shade = 0; shade < SHADES; shade++) {
    const strength = 1 - shade / SHADES
    ctx.fillStyle = shade === 0 ? '#d8ffe4' : `rgba(0, 255, 90, ${strength ** 1.4 * 0.85})`
    GLYPHS.forEach((glyph, i) => ctx.fillText(glyph, (i + 0.5) * size, (shade + 0.5) * size))
  }
  return atlas
}

function createDrop(rows, y) {
  const length = 10 + randomInt(Math.max(rows * 0.6, 10))
  return { y: y ?? -randomInt(rows / 2), length, speed: 6 + Math.random() * 16 }
}

export default function MatrixRain() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let size, cols, rows, atlas, cells, drops
    let last = 0
    let raf

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(window.innerWidth * dpr)
      canvas.height = Math.round(window.innerHeight * dpr)
      const newSize = Math.round(CELL * dpr)
      if (newSize !== size) {
        size = newSize
        atlas = createAtlas(size)
      }
      cols = Math.ceil(canvas.width / size)
      rows = Math.ceil(canvas.height / size)
      cells = Uint8Array.from({ length: cols * rows }, () => randomInt(GLYPHS.length))
      drops = Array.from({ length: cols }, () => [
        createDrop(rows, randomInt(rows * 1.5)),
        createDrop(rows),
      ])
    }

    const draw = (dt) => {
      for (let n = cells.length * dt * 0.4; n > 0; n--) {
        cells[randomInt(cells.length)] = randomInt(GLYPHS.length)
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const pace = reducedMotion.matches ? 0.15 : 1
      drops.forEach((column, col) => {
        column.forEach((drop, i) => {
          drop.y += drop.speed * pace * dt
          const head = Math.floor(drop.y)
          if (head - drop.length > rows) {
            column[i] = createDrop(rows)
            return
          }
          const end = Math.min(drop.length, head + 1)
          for (let d = Math.max(0, head - rows + 1); d < end; d++) {
            const row = head - d
            const shade = d === 0 ? 0 : 1 + Math.floor((d / drop.length) * (SHADES - 1))
            ctx.drawImage(
              atlas,
              cells[row * cols + col] * size, shade * size, size, size,
              col * size, row * size, size, size,
            )
          }
        })
      })
    }

    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      const elapsed = now - last
      if (elapsed < FRAME_MS - 2) return
      last = now
      // Capped so the rain doesn't jump after the tab was in the background.
      draw(Math.min(elapsed / 1000, 0.1))
    }

    resize()
    window.addEventListener('resize', resize)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="rain" aria-hidden="true" />
}
