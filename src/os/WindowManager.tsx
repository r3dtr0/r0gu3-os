import { useRef } from 'react'
import { Minus, Square, X, Copy } from 'lucide-react'
import { APP_BY_ID, type AppId } from '../data/apps'
import { useOS, type WindowState } from './OSContext'

function AppWindow({ state }: { state: WindowState }) {
  const { activeId, focusApp, closeApp, minimizeApp, toggleMaximize, moveWindow, resizeWindow } = useOS()
  const app = APP_BY_ID[state.id]
  const Icon = app.icon
  const Content = app.component
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; x: number; y: number } | null>(null)
  const resizeRef = useRef<{ pointerId: number; startX: number; startY: number; width: number; height: number } | null>(null)
  const isActive = activeId === state.id && !state.minimized

  const beginDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (state.maximized || window.innerWidth < 720 || (event.target as HTMLElement).closest('.window-controls')) return
    focusApp(state.id)
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: state.x, y: state.y }
  }
  const drag = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = dragRef.current
    if (!start || start.pointerId !== event.pointerId) return
    const x = Math.min(window.innerWidth - 120, Math.max(-state.width + 180, start.x + event.clientX - start.startX))
    const y = Math.min(window.innerHeight - 100, Math.max(43, start.y + event.clientY - start.startY))
    moveWindow(state.id, x, y)
  }
  const endDrag = () => { dragRef.current = null }

  const beginResize = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (state.maximized) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    resizeRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, width: state.width, height: state.height }
    focusApp(state.id)
  }
  const resize = (event: React.PointerEvent<HTMLButtonElement>) => {
    const start = resizeRef.current
    if (!start || start.pointerId !== event.pointerId) return
    resizeWindow(
      state.id,
      Math.min(window.innerWidth - state.x - 8, Math.max(520, start.width + event.clientX - start.startX)),
      Math.min(window.innerHeight - state.y - 8, Math.max(360, start.height + event.clientY - start.startY)),
    )
  }

  const position = state.maximized
    ? { left: 12, top: 48, width: 'calc(100vw - 24px)', height: 'calc(100dvh - 142px)' }
    : { left: state.x, top: state.y, width: state.width, height: state.height }

  return (
    <section
      className={`os-window ${isActive ? 'is-active' : ''} ${state.maximized ? 'is-maximized' : ''}`}
      style={{ ...position, zIndex: state.z, display: state.minimized ? 'none' : 'flex' }}
      onPointerDown={() => focusApp(state.id)}
      aria-label={app.title}
      data-app-window={state.id}
    >
      <div
        className="window-titlebar"
        onPointerDown={beginDrag}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={() => toggleMaximize(state.id)}
      >
        <div className="window-title">
          <span className="window-app-icon" style={{ color: app.color, backgroundColor: `${app.color}16` }}><Icon size={14} strokeWidth={1.8} /></span>
          <span>{app.title}</span>
          <span className="window-local-badge">LOCAL</span>
        </div>
        <div className="window-controls">
          <button onClick={() => minimizeApp(state.id)} aria-label={`Minimize ${app.title}`} title="Minimize"><Minus size={14} /></button>
          <button onClick={() => toggleMaximize(state.id)} aria-label={state.maximized ? `Restore ${app.title}` : `Maximize ${app.title}`} title={state.maximized ? 'Restore' : 'Maximize'}>
            {state.maximized ? <Copy size={12} /> : <Square size={11} />}
          </button>
          <button className="window-close" onClick={() => closeApp(state.id)} aria-label={`Close ${app.title}`} title="Close"><X size={14} /></button>
        </div>
      </div>
      <div className="window-content"><Content /></div>
      {!state.maximized && (
        <button
          className="window-resize-handle"
          aria-label={`Resize ${app.title}`}
          onPointerDown={beginResize}
          onPointerMove={resize}
          onPointerUp={() => { resizeRef.current = null }}
          onPointerCancel={() => { resizeRef.current = null }}
        />
      )}
    </section>
  )
}

export default function WindowManager() {
  const { windows } = useOS()
  return (
    <div className="window-layer">
      {(Object.keys(windows) as AppId[]).map(id => {
        const state = windows[id]
        return state?.open ? <AppWindow key={id} state={state} /> : null
      })}
    </div>
  )
}
