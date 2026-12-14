import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fitDistance, loadThree, prefersReducedMotion } from '../utils/three'

// Every series is a bound volume on one shelf. A book is as thick as its
// series is long: one page per note, between two boards, with the title on
// the spine. The newest page is amber. Hover a book and it slides out; hover
// a page to read its note; click a page to open the note, a spine for the series.
const HEIGHT = 3.0
const DEPTH = 2.2
const BOARD = 0.07
const PAGE = 0.05
const PAGE_GAP = 0.008
const BOOK_GAP = 0.16
const PULL = 0.75
const PEEK = 0.22

const SIGNAL = 0x1fefd7
const AMBER = 0xf6c453
const BONE = 0xe4e1d8
const RAISE = 0x1d2026
const LINE = 0x2b2f37
const SPINE = 0x23272e

function bookWidth(count) {
  return BOARD * 2 + count * (PAGE + PAGE_GAP)
}

// Spine label drawn into a canvas: title reading top to bottom, count at the foot
function spineTexture(THREE, label, count, width) {
  const scale = 160
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(32, Math.round(width * scale))
  canvas.height = Math.round(HEIGHT * scale)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#23272e'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  const font = (px) => `600 ${px}px "IBM Plex Sans Condensed", "Arial Narrow", sans-serif`
  // shrink the title to fit the spine, down to a floor, then truncate
  let size = Math.min(canvas.width * 0.5, 40)
  const room = () => canvas.height - 28 - size * 2.6
  ctx.font = font(size)
  while (ctx.measureText(label).width > room() && size > 24) {
    size -= 1
    ctx.font = font(size)
  }
  ctx.save()
  ctx.translate(canvas.width / 2, 28)
  ctx.rotate(Math.PI / 2)
  ctx.fillStyle = '#e4e1d8'
  ctx.textBaseline = 'middle'
  let text = label
  while (ctx.measureText(text).width > room() && text.length > 4) text = `${text.slice(0, -2).trimEnd()}…`
  ctx.fillText(text, 0, 0)
  ctx.restore()
  ctx.fillStyle = '#8b9099'
  ctx.font = `${Math.min(size, 30)}px "IBM Plex Sans Condensed", "Arial Narrow", sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText(String(count), canvas.width / 2, canvas.height - size * 0.9)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Flat shelf for browsers without WebGL: one spine per series, width by note count
function FlatShelf({ stacks }) {
  return (
    <ul className="series-shelf-flat">
      {stacks.map((s) => (
        <li key={s.key} style={{ flexGrow: s.posts.length + 6 }}>
          <Link to={`/series/${s.key}`}>
            <span className="series-shelf-flat-title">{s.label}</span>
            <span className="series-shelf-flat-count">{s.posts.length}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function SeriesShelf({ stacks }) {
  const containerRef = useRef(null)
  const navigate = useNavigate()
  const [tooltip, setTooltip] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return undefined

    let disposed = false
    let cleanup = () => {}

    Promise.all([loadThree(), document.fonts?.ready])
      .then(([THREE]) => {
        if (disposed) return
        const reduceMotion = prefersReducedMotion()

        let renderer
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
        } catch {
          setFailed(true)
          return
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        container.appendChild(renderer.domElement)

        const scene = new THREE.Scene()
        scene.add(new THREE.AmbientLight(0xffffff, 0.75))
        const key = new THREE.DirectionalLight(0xffffff, 1.3)
        key.position.set(-4, 7, 6)
        scene.add(key)

        const world = new THREE.Group()
        scene.add(world)

        const box = new THREE.BoxGeometry(1, 1, 1)
        const boardMaterial = new THREE.MeshStandardMaterial({ color: RAISE, roughness: 0.7 })
        const shelfMaterial = new THREE.MeshStandardMaterial({ color: LINE, roughness: 0.8 })
        const disposables = [box, boardMaterial, shelfMaterial]

        const books = []
        const pages = []
        const total = stacks.reduce((sum, s) => sum + bookWidth(s.posts.length), 0) + BOOK_GAP * (stacks.length - 1)
        let x = -total / 2

        stacks.forEach((stack, b) => {
          const count = stack.posts.length
          const width = bookWidth(count)
          const book = new THREE.Group()
          book.position.x = x + width / 2
          world.add(book)

          for (const side of [-1, 1]) {
            const board = new THREE.Mesh(box, boardMaterial)
            board.scale.set(BOARD, HEIGHT, DEPTH)
            board.position.x = side * (width / 2 - BOARD / 2)
            book.add(board)
          }

          const texture = spineTexture(THREE, stack.label, count, width)
          const spineMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: texture,
            emissive: SIGNAL,
            emissiveIntensity: 0,
            roughness: 0.6,
          })
          const sideMaterial = new THREE.MeshStandardMaterial({ color: SPINE, roughness: 0.7 })
          disposables.push(texture, spineMaterial, sideMaterial)
          // box faces: +x, -x, +y, -y, +z (front: the spine), -z
          const spine = new THREE.Mesh(box, [sideMaterial, sideMaterial, sideMaterial, sideMaterial, spineMaterial, sideMaterial])
          spine.scale.set(width, HEIGHT, 0.08)
          spine.position.z = DEPTH / 2
          spine.userData = { kind: 'book', book: b }
          book.add(spine)

          stack.posts.forEach((post, i) => {
            const isLatest = i === count - 1
            const age = count > 1 ? i / (count - 1) : 1
            const colour = isLatest
              ? new THREE.Color(AMBER)
              : new THREE.Color(BONE).lerp(new THREE.Color(SIGNAL), 0.15 + age * 0.35).lerp(new THREE.Color(RAISE), 0.55 - age * 0.3)
            const material = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.85 })
            disposables.push(material)
            const page = new THREE.Mesh(box, material)
            page.scale.set(PAGE, HEIGHT * 0.94, DEPTH * 0.94)
            page.position.set(-width / 2 + BOARD + PAGE_GAP + i * (PAGE + PAGE_GAP) + PAGE / 2, -HEIGHT * 0.03, -0.02)
            page.userData = { kind: 'page', book: b, index: pages.length }
            book.add(page)
            pages.push({ mesh: page, material, colour, post, stack, i, count, baseY: page.position.y, lift: 0 })
          })

          books.push({ group: book, spine, spineMaterial, stack, pull: 0, enter: reduceMotion ? 1 : 0, delay: b * 0.09 })
          x += width + BOOK_GAP
        })

        const shelf = new THREE.Mesh(box, shelfMaterial)
        shelf.scale.set(total + 0.8, 0.14, DEPTH + 0.5)
        shelf.position.set(0, -HEIGHT / 2 - 0.07, 0.1)
        world.add(shelf)

        const bounds = new THREE.Box3().setFromObject(world)
        bounds.max.z += PULL
        bounds.max.y += PEEK
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200)
        const viewDir = new THREE.Vector3(0.1, 0.48, 1).normalize()

        const resize = () => {
          const { clientWidth: w, clientHeight: h } = container
          if (!w || !h) return
          renderer.setSize(w, h, false)
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          camera.userData.distance = fitDistance(THREE, camera, bounds, viewDir, 0.92)
        }
        const observer = new ResizeObserver(resize)
        observer.observe(container)
        resize()

        const raycaster = new THREE.Raycaster()
        const pointer = new THREE.Vector2()
        const targets = [...books.map((bk) => bk.spine), ...pages.map((p) => p.mesh)]
        const sway = { x: 0, y: 0 }
        let hover = null

        const describe = (hit) => {
          if (!hit) return null
          if (hit.kind === 'page') {
            const page = pages[hit.index]
            return { title: page.post.title, meta: `${page.stack.label}, note ${page.i + 1} of ${page.count}` }
          }
          const { stack } = books[hit.book]
          return { title: stack.label, meta: `${stack.posts.length} notes. Click to open the series.` }
        }

        const onMove = (e) => {
          const rect = renderer.domElement.getBoundingClientRect()
          pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
          pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
          raycaster.setFromCamera(pointer, camera)
          const hit = raycaster.intersectObjects(targets, false)[0]?.object.userData || null
          const same = hit && hover && hit.kind === hover.kind && (hit.kind === 'page' ? hit.index === hover.index : hit.book === hover.book)
          if (!same) {
            hover = hit
            renderer.domElement.style.cursor = hit ? 'pointer' : ''
            setTooltip(describe(hit))
          }
          if (hover) setTooltip((t) => t && { ...t, x: e.clientX - rect.left, y: e.clientY - rect.top })
        }
        const onLeave = () => {
          hover = null
          renderer.domElement.style.cursor = ''
          setTooltip(null)
        }
        const onClick = () => {
          if (!hover) return
          if (hover.kind === 'page') navigate(`/notes/${pages[hover.index].post.slug}`)
          else navigate(`/series/${books[hover.book].stack.key}`)
        }
        const onPointer = (e) => {
          sway.x = (e.clientX / window.innerWidth) * 2 - 1
          sway.y = (e.clientY / window.innerHeight) * 2 - 1
        }
        renderer.domElement.addEventListener('pointermove', onMove)
        renderer.domElement.addEventListener('pointerleave', onLeave)
        renderer.domElement.addEventListener('click', onClick)
        window.addEventListener('pointermove', onPointer)

        const bone = new THREE.Color(BONE)
        const up = new THREE.Vector3(0, 1, 0)
        const camPos = new THREE.Vector3()
        const start = performance.now()
        let frame
        const tick = (time) => {
          const t = (time - start) * 0.001
          const ease = reduceMotion ? 1 : 0.16

          books.forEach((bk, b) => {
            // one load moment: books slide onto the shelf from the front, left to right
            if (bk.enter < 1) bk.enter = Math.min(1, Math.max(0, (t - bk.delay) / 0.6))
            const settle = 1 - (1 - bk.enter) ** 3
            const target = hover && hover.book === b ? PULL : 0
            bk.pull += (target - bk.pull) * ease
            bk.group.position.z = bk.pull + (1 - settle) * 3
            bk.group.position.y = (1 - settle) * 0.4
            bk.spineMaterial.emissiveIntensity = hover && hover.kind === 'book' && hover.book === b ? 0.06 : 0
          })

          pages.forEach((page, n) => {
            const lit = hover && hover.kind === 'page' && hover.index === n
            page.lift += ((lit ? PEEK : 0) - page.lift) * ease
            page.mesh.position.y = page.baseY + page.lift
            page.material.color.copy(page.colour)
            if (lit) page.material.color.lerp(bone, 0.5)
          })

          const distance = camera.userData.distance || 12
          camPos.copy(viewDir).applyAxisAngle(up, reduceMotion ? 0 : sway.x * 0.12).multiplyScalar(distance)
          camPos.y += reduceMotion ? 0 : -sway.y * 0.35
          camera.position.copy(camPos)
          camera.lookAt(0, 0, 0)

          renderer.render(scene, camera)
          frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)

        cleanup = () => {
          cancelAnimationFrame(frame)
          observer.disconnect()
          renderer.domElement.removeEventListener('pointermove', onMove)
          renderer.domElement.removeEventListener('pointerleave', onLeave)
          renderer.domElement.removeEventListener('click', onClick)
          window.removeEventListener('pointermove', onPointer)
          disposables.forEach((d) => d.dispose())
          renderer.dispose()
          renderer.domElement.remove()
        }
      })
      .catch(() => {
        if (!disposed) setFailed(true)
      })

    return () => {
      disposed = true
      cleanup()
    }
  }, [stacks, navigate])

  if (failed) {
    return (
      <div className="series-shelf">
        <FlatShelf stacks={stacks} />
      </div>
    )
  }

  return (
    <div className="series-shelf">
      <div ref={containerRef} className="series-shelf-canvas" aria-hidden="true" />
      {tooltip && tooltip.x != null && (
        <div className="scene-tooltip" style={{ left: tooltip.x, top: tooltip.y }}>
          <b>{tooltip.title}</b>
          <span>{tooltip.meta}</span>
        </div>
      )}
      <p className="series-model-hint">
        Each book is a series and each page a note, newest in amber. Hover a page to read it, click to open.
      </p>
    </div>
  )
}
