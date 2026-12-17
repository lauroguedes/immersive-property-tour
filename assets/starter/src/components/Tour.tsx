import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { chapters, last, chapterAt } from './chapters'
import { localize, type Language } from './locale'
import Ambience from './Ambience'

const World = lazy(() => import('./World'))
const number = (n: number) => String(n + 1).padStart(2, '0')
const Arrow = ({ angle = 0 }) => (
  <svg
    aria-hidden
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.3"
    style={{ transform: 'rotate(' + angle + 'deg)' }}
  >
    <path d="M3 12h17m-7-7 7 7-7 7" />
  </svg>
)

// Wait for the actual CSS transitions, including interrupted entrances.
// Reduced motion has no animations to wait for.
function settled(element: HTMLElement) {
  return Promise.allSettled(element.getAnimations().map((animation) => animation.finished))
}

function snapshot(source: HTMLCanvasElement, layer: HTMLDivElement) {
  const frame = document.createElement('canvas')
  frame.width = source.width
  frame.height = source.height
  const ctx = frame.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(source, 0, 0)
  // A second selection can interrupt a dissolve. Preserve the visible mix.
  const previous = layer.firstElementChild
  if (previous instanceof HTMLCanvasElement) {
    ctx.globalAlpha = Number(getComputedStyle(layer).opacity)
    ctx.drawImage(previous, 0, 0, frame.width, frame.height)
  }
  return frame
}

async function dismiss(...dialogs: (HTMLDialogElement | null)[]) {
  const panels = dialogs.filter((panel): panel is HTMLDialogElement => !!panel?.open)
  if (panels.some((panel) => panel.classList.contains('closing'))) return false
  for (const panel of panels) panel.classList.add('closing')
  await Promise.all(panels.map(settled))
  // Close nested panels from the top down so focus returns to the opener.
  for (const panel of panels) {
    panel.close()
    panel.classList.remove('closing')
  }
  return true
}

function cancelPanel(event: SyntheticEvent<HTMLDialogElement>) {
  event.preventDefault()
  void dismiss(event.currentTarget)
}

class SafeCanvas extends Component<{ children: ReactNode; fail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.fail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function Tour({ language }: { language: Language }) {
  const t = localize(language)
  const flight = document.querySelector<HTMLDialogElement>('#flight')
  const initialAt = useRef(new URLSearchParams(location.search).get('at'))
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const [light, setLight] = useState(
    () => motion.matches || new URLSearchParams(location.search).has('stills'),
  )
  const [unavailable, unsupported] = useState(false)
  const [index, chapter] = useState(0)
  const [loaded, report] = useState(0)
  const [open, setOpen] = useState(false)
  const p = useRef(0),
    header = useRef<HTMLDivElement>(null),
    line = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDialogElement>(null)
  const details = useRef<HTMLDialogElement>(null)
  const capture = useRef<(() => HTMLCanvasElement) | null>(null)
  const still = useRef<HTMLImageElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const sceneFade = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLButtonElement>(null)
  const [selected, select] = useState<number | null>(null)
  const room = selected === null ? null : t.rooms[selected]
  const smooth = useRef<Lenis | null>(null)
  const active = t.rooms[index]
  const ready = light || loaded === 100
  const fail = useCallback(() => {
    unsupported(true)
    setLight(true)
  }, [])
  useEffect(() => {
    if (!light) {
      const test = document.createElement('canvas').getContext('webgl2')
      if (!test || test.getParameter(test.MAX_TEXTURE_SIZE) < 6144) fail()
      test?.getExtension('WEBGL_lose_context')?.loseContext()
    }
    const onChange = () => {
      if (motion.matches) setLight(true)
    }
    motion.addEventListener('change', onChange)
    return () => motion.removeEventListener('change', onChange)
  }, [])
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    const lenis = light
      ? null
      : new Lenis({
          lerp: 0.105,
          wheelMultiplier: 0.94,
          syncTouch: false,
          prevent: () => Boolean(flight?.open || menu.current?.open || details.current?.open),
        })
    smooth.current = lenis
    const raf = (t: number) => lenis?.raf(t * 1000)
    if (lenis) {
      lenis.on('scroll', ScrollTrigger.update)
      gsap.ticker.add(raf)
    }
    const update = ({ progress }: ScrollTrigger) => {
      p.current = progress
      const percent = progress * 100
      const i = chapterAt(percent)
      chapter(i)
      if (line.current) line.current.style.transform = 'scaleX(' + (0.035 + 0.965 * progress) + ')'
      if (header.current) {
        const edge = chapters[i + 1]?.from ?? 110
        const fade = light
          ? 1
          : Math.min(
              1,
              Math.max(0, edge - percent) / 1.8,
              i ? (percent - chapters[i].from) / 1.5 : Math.max(0, 1 - percent / 10),
            )
        header.current.style.opacity = String(fade)
        header.current.style.transform = 'translateY(' + (1 - fade) * 12 + 'px)'
      }
    }
    const trigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: update,
      onRefresh: update,
    })
    if (initialAt.current !== null) {
      const target = Math.max(0, Math.min(100, Number(initialAt.current) || 0))
      initialAt.current = null
      window.scrollTo(0, (target / 100) * (document.documentElement.scrollHeight - innerHeight))
      trigger.update()
    }
    update(trigger)
    return () => {
      gsap.ticker.remove(raf)
      trigger.kill()
      lenis?.destroy()
      smooth.current = null
    }
  }, [light])
  function showDetails(i: number) {
    smooth.current?.stop()
    select(i)
    details.current?.showModal()
    if (details.current) details.current.scrollTop = 0
  }
  async function go(i: number) {
    const layer = sceneFade.current
    const text = labels.current
    if (!layer || !text || text.classList.contains('leaving')) return
    const shot = chapters[i].shot
    const target = (shot / 100) * (document.documentElement.scrollHeight - innerHeight)
    if (Math.abs(scrollY - target) < 0.5) {
      await dismiss(details.current, menu.current)
      return
    }

    const animate = !motion.matches
    if (animate && light) {
      const preview = new Image()
      preview.src = '/images/' + shot + '.webp'
    }
    smooth.current?.stop()
    text.classList.add('leaving')
    const [closed] = await Promise.all([dismiss(details.current, menu.current), settled(text)])
    text.classList.remove('leaving')
    if (!closed) return

    // Only the outgoing scene loses opacity. The destination stays fully
    // opaque underneath it, with a single shared gradient and interface.
    let outgoing: HTMLCanvasElement | HTMLImageElement | null = null
    if (animate) {
      if (still.current?.naturalWidth) outgoing = still.current.cloneNode() as HTMLImageElement
      else if (capture.current) outgoing = snapshot(capture.current(), layer)
    }
    if (outgoing) {
      layer.replaceChildren(outgoing)
      layer.classList.add('covering')
    }
    smooth.current?.start()
    if (smooth.current) smooth.current.scrollTo(target, { immediate: true })
    else window.scrollTo(0, target)
    ScrollTrigger.update()
    if (!outgoing) return

    // Allow the new pose to render or the replacement photograph to decode.
    await new Promise<void>((done) =>
      requestAnimationFrame(() => requestAnimationFrame(() => done())),
    )
    if (still.current) await still.current.decode().catch(() => {})
    if (layer.firstChild !== outgoing) return
    layer.classList.remove('covering')
    await settled(layer)
    outgoing.remove()
  }
  return (
    <main
      className="tour"
      data-ready={ready ? 100 : loaded}
      data-mode={light ? 'stills' : 'webgl'}
      data-chapter={index + 1}
    >
      {light ? (
        <img
          ref={still}
          className="fixed inset-0 w-full h-full object-cover"
          src={'/images/' + active.shot + '.webp'}
          alt={active.name + t.location}
        />
      ) : (
        <SafeCanvas fail={fail}>
          <Suspense fallback={null}>
            <World capture={capture} marker={marker} progress={p} report={report} fail={fail} />
          </Suspense>
        </SafeCanvas>
      )}
      <div
        ref={sceneFade}
        className="scene-fade fixed inset-0 pointer-events-none"
        aria-hidden="true"
      />
      <div className="veil fixed inset-0 pointer-events-none" />
      <div
        inert={!ready}
        className="frame fixed inset-0 flex flex-col justify-between pointer-events-none"
      >
        <header className="flex items-center justify-between">
          <button className="brand" aria-label={t.home} onClick={() => go(0)}>
            <img src="/mark.svg" alt="" />
          </button>
          <div className="tools flex items-center">
            <Ambience labels={t} />
            <button
              className="menu flex items-center gap-4"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => {
                smooth.current?.stop()
                menu.current?.showModal()
                setOpen(true)
              }}
            >
              {t.chapters} <span className="burger" aria-hidden />
            </button>
          </div>
        </header>
        <div ref={labels} className="room-labels absolute inset-0">
          <div
            className={'caption ' + (index === 0 ? 'hero' : index === last ? 'last' : '')}
            ref={header}
          >
            <div className="kicker flex items-center">{active.line}</div>
            <h1>{active.title}</h1>
            {!light && index !== last && (
              <span className="look-hint">
                <svg
                  aria-hidden="true"
                  width="38"
                  height="22"
                  viewBox="0 0 38 22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M6 7l-4 4 4 4m26-8 4 4-4 4M2 11h7m20 0h7" />
                  <path d="M16 20l-4-7c-.9-1.8.8-3 2.2-1.8l2.2 2V4a1.5 1.5 0 0 1 3 0v6l3.7.5c2 .3 3.2 1.5 2.9 3.6L25 20" />
                </svg>
                {t.drag}
              </span>
            )}
            {index === last && (
              <>
                <p>{t.facts}</p>
                <button className="replay flex items-center gap-4" onClick={() => go(0)}>
                  {t.restart} <Arrow angle={-90} />
                </button>
              </>
            )}
          </div>
          <button
            ref={marker}
            className="marker"
            aria-label={t.explore + active.name}
            aria-haspopup="dialog"
            hidden={index === last}
            onClick={() => showDetails(index)}
          >
            <span className="plus" aria-hidden />
            <span className="hint">{active.feature}</span>
          </button>
        </div>
        <footer className="flex items-center justify-between">
          <button
            className="counter flex items-center"
            aria-label={t.index}
            onClick={() => {
              smooth.current?.stop()
              menu.current?.showModal()
              setOpen(true)
            }}
          >
            <span>{number(index)}</span>
            <span className="track">
              <span ref={line} />
            </span>
            <span className="total">{number(last)}</span>
            <span className="room" aria-live="polite">
              {active.name}
            </span>
          </button>
          {index !== last && (
            <button
              aria-label={t.scroll}
              className="scroll flex items-center"
              onClick={() => go(index + 1)}
            >
              <span className="circle">
                <Arrow angle={90} />
              </span>
              <span>{t.scroll}</span>
            </button>
          )}
          <div className="arrows flex items-center gap-3">
            <button
              className="circle"
              aria-label={t.previous}
              disabled={!index}
              onClick={() => go(index - 1)}
            >
              <Arrow angle={180} />
            </button>
            <button
              className="circle"
              aria-label={t.next}
              disabled={index === last}
              onClick={() => go(index + 1)}
            >
              <Arrow />
            </button>
          </div>
        </footer>
      </div>
      <dialog
        aria-label={t.chapters}
        ref={menu}
        onCancel={cancelPanel}
        onClose={() => {
          setOpen(false)
          smooth.current?.start()
        }}
        onClick={(e) => {
          if (
            e.clientX < e.currentTarget.getBoundingClientRect().left &&
            e.target === e.currentTarget
          )
            dismiss(menu.current)
        }}
        data-lenis-prevent=""
      >
        <div className="flex items-center justify-between">
          <span>{t.chapters}</span>
          <button className="close" onClick={() => dismiss(menu.current)}>
            {t.close} <span aria-hidden>×</span>
          </button>
        </div>
        <nav>
          {t.rooms.map(({ name }, i) => (
            <div className="chapter-row" key={name}>
              <button
                className="item"
                aria-current={index === i ? 'step' : undefined}
                onClick={() => go(i)}
              >
                <span>{number(i)}</span>
                {name}
                <Arrow angle={-45} />
              </button>
              {i !== last && (
                <button
                  className="info"
                  aria-label={t.details(name)}
                  aria-haspopup="dialog"
                  onClick={() => showDetails(i)}
                >
                  <span aria-hidden>i</span>
                </button>
              )}
            </div>
          ))}
        </nav>
        <div className="menu-actions">
          {unavailable ? (
            <span>{t.stills}</span>
          ) : (
            <button
              className="switch"
              onClick={async () => {
                if (!(await dismiss(menu.current))) return
                if (light) report(0)
                setLight(!light)
              }}
            >
              {light ? t.enable3D : t.switchStills}
            </button>
          )}
          {flight && (
            <button
              className="switch"
              onClick={async () => {
                if (await dismiss(menu.current)) flight?.dispatchEvent(new Event('replay'))
              }}
            >
              {t.replay}
            </button>
          )}
        </div>
      </dialog>
      <dialog
        className="details"
        ref={details}
        onCancel={cancelPanel}
        aria-labelledby="room-title"
        data-lenis-prevent=""
        onClick={(e) => {
          if (
            e.target === e.currentTarget &&
            e.clientX < e.currentTarget.getBoundingClientRect().left
          )
            dismiss(details.current)
        }}
        onClose={() => {
          select(null)
          if (!menu.current?.open) smooth.current?.start()
        }}
      >
        <button
          className="dismiss circle"
          aria-label={t.closeDetails}
          onClick={() => dismiss(details.current)}
        >
          <span className="plus" aria-hidden />
        </button>
        {room && selected !== null && (
          <article>
            <img src={'/images/' + room.shot + '.webp'} alt={room.feature} />
            <section>
              <div className="kicker flex items-center">
                {number(selected)} &nbsp; / &nbsp; {room.level}
              </div>
              <h2 id="room-title">{room.name}</h2>
              <p>{room.description}</p>
              <dl>
                <dt>{t.materials}</dt>
                <dd>{room.finish}</dd>
                <dt>{t.design}</dt>
                <dd>{room.detail}</dd>
              </dl>
              <button
                className="replay flex items-center gap-4"
                onClick={() => (menu.current?.open ? go(selected) : dismiss(details.current))}
              >
                {menu.current?.open ? t.visit + room.name : t.back}{' '}
                <Arrow angle={menu.current?.open ? -45 : 0} />
              </button>
            </section>
          </article>
        )}
      </dialog>
      {!ready && (
        <div
          className="loading fixed inset-0 flex flex-col justify-center items-center"
          role="status"
        >
          <img src="/mark.svg" alt={t.title} />
          <span>
            {t.loading} · {loaded}%
          </span>
          <progress max="100" value={loaded} />
          <button onClick={() => setLight(true)}>{t.useStills}</button>
        </div>
      )}
    </main>
  )
}
