import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, CalendarDays, CheckCircle2, ChevronRight, Command, FileText, Wifi, WifiOff } from 'lucide-react'
import { PRODUCTIVITY_APPS } from '../data/apps'
import { useOS } from './OSContext'

interface CalendarEvent { id: string; title: string; date: string; time: string; color: string }

function DesktopIcon({ appId }: { appId: typeof PRODUCTIVITY_APPS[number]['id'] }) {
  const { openApp, windows } = useOS()
  const app = PRODUCTIVITY_APPS.find(item => item.id === appId)!
  const Icon = app.icon
  const isOpen = windows[app.id]?.open
  return (
    <button className="desktop-icon" onDoubleClick={() => openApp(app.id)} onClick={() => openApp(app.id)} aria-label={`Open ${app.title}`}>
      <span className="desktop-icon__glyph" style={{ '--app-color': app.color } as React.CSSProperties}>
        <Icon size={25} strokeWidth={1.55} />
      </span>
      <span className="desktop-icon__label">{app.shortTitle}</span>
      {isOpen && <span className="desktop-icon__open" />}
    </button>
  )
}

function AgendaWidget() {
  const { openApp } = useOS()
  const events = useMemo<CalendarEvent[]>(() => {
    try {
      const all = JSON.parse(localStorage.getItem('rogue_calendar_events') || '[]') as CalendarEvent[]
      const today = new Date()
      const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      return all.filter(event => event.date >= key).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)).slice(0, 3)
    } catch { return [] }
  }, [])
  return (
    <div className="desktop-widget agenda-widget">
      <div className="widget-heading"><span><CalendarDays size={13} /> UP NEXT</span><button onClick={() => openApp('calendar')} aria-label="Open Calendar"><ArrowUpRight size={14} /></button></div>
      {events.length ? events.map(event => (
        <button className="agenda-row" key={event.id} onClick={() => openApp('calendar')}>
          <span className="agenda-dot" style={{ background: event.color }} />
          <span><strong>{event.title}</strong><small>{event.date === new Date().toISOString().slice(0, 10) ? 'Today' : event.date.slice(5)} · {event.time}</small></span>
        </button>
      )) : (
        <button className="agenda-empty" onClick={() => openApp('calendar')}>Your agenda is clear.<span>Plan something <ChevronRight size={12} /></span></button>
      )}
    </div>
  )
}

function SystemWidget() {
  const { preferences, openApp } = useOS()
  const [online, setOnline] = useState(navigator.onLine)
  const [renderer, setRenderer] = useState(window.__R0GU3_GPU__ || 'INITIALIZING')
  useEffect(() => {
    const rendererTimer = setInterval(() => setRenderer(window.__R0GU3_GPU__ || 'INITIALIZING'), 1000)
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => { clearInterval(rendererTimer); window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  return (
    <div className="desktop-widget system-widget">
      <div className="widget-heading"><span>SYSTEM / LIVE</span><span className="live-pip">READY</span></div>
      <button className="system-row" onClick={() => openApp('settings')}>
        <span className="system-row__icon">{online ? <Wifi size={15} /> : <WifiOff size={15} />}</span>
        <span><strong>{online ? 'Network available' : 'Offline workspace'}</strong><small>{online ? 'Browser apps can connect' : 'Local tools remain ready'}</small></span>
        <ChevronRight size={13} />
      </button>
      <button className="system-row" onClick={() => openApp('todo')}>
        <span className="system-row__icon"><CheckCircle2 size={15} /></span>
        <span><strong>Local-first</strong><small>Your work stays in this browser</small></span>
        <ChevronRight size={13} />
      </button>
      <div className="render-readout"><span>RENDERER</span><strong>{renderer}</strong><span>{preferences.performance.toUpperCase()}</span></div>
    </div>
  )
}

export default function Desktop({ onOpenLauncher }: { onOpenLauncher: () => void }) {
  const { username, openApp } = useOS()
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  return (
    <main className="desktop" aria-label="R0GU3 desktop">
      <div className="desktop-icons" aria-label="Applications">
        {PRODUCTIVITY_APPS.map(app => <DesktopIcon key={app.id} appId={app.id} />)}
      </div>

      <section className="desktop-hero">
        <div className="desktop-hero__eyebrow"><span /> PERSONAL WEB DESKTOP <span>05</span></div>
        <h1 className="desktop-wordmark" aria-label="R0GU3 OS"><span>R0GU3</span><small>OS</small></h1>
        <p className="desktop-tagline">Ten tools. One space. Entirely yours.</p>
        <div className="desktop-greeting">
          <span>{greeting}, {username}.</span>
          <strong>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong>
          <small>{now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</small>
        </div>
        <div className="desktop-actions">
          <button className="primary-action" onClick={onOpenLauncher}><Command size={15} /> Explore apps <kbd>Ctrl K</kbd></button>
          <button className="secondary-action" onClick={() => openApp('notes')}><FileText size={15} /> Take a note</button>
        </div>
      </section>

      <aside className="desktop-widgets" aria-label="Desktop widgets">
        <SystemWidget />
        <AgendaWidget />
      </aside>
      <div className="desktop-coordinate" aria-hidden="true">R0GU3 / LOCAL SESSION / {String(now.getFullYear())}</div>
    </main>
  )
}
