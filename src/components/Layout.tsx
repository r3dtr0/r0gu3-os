import { useCallback, useEffect, useState } from 'react'
import {
  Bell, Check, ChevronDown, Command, Grid2X2, LockKeyhole, MonitorUp,
  PanelTop, Settings, SlidersHorizontal, Volume2, VolumeX, Wifi, WifiOff, X,
} from 'lucide-react'
import { APPS, APP_BY_ID } from '../data/apps'
import { useOS } from '../os/OSContext'
import Desktop from '../os/Desktop'
import WindowManager from '../os/WindowManager'
import Launcher from '../os/Launcher'
import LiveWallpaper from './LiveWallpaper'

const ACCENTS = ['#65fbd2', '#51d8ff', '#a98bff', '#ff71ce', '#ffbd59']

function Brand({ onClick }: { onClick: () => void }) {
  return <button className="brand-button" onClick={onClick} aria-label="Open application launcher"><span className="brand-symbol"><span>R</span><i /></span><span className="brand-name">R0GU3 <small>OS</small></span></button>
}

function TopBar({ onLauncher, popup, setPopup }: { onLauncher: () => void; popup: string | null; setPopup: (value: string | null) => void }) {
  const { activeId, preferences, updatePreferences, playUiSound } = useOS()
  const [now, setNow] = useState(new Date())
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update); window.addEventListener('offline', update)
    return () => { clearInterval(timer); window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  const activeApp = activeId ? APP_BY_ID[activeId] : null
  return (
    <header className="topbar">
      <div className="topbar-left"><Brand onClick={onLauncher} /><span className="topbar-divider" /><span className="topbar-location">{activeApp ? activeApp.title : 'Desktop'}<small>{activeApp ? 'APPLICATION' : 'LOCAL SESSION'}</small></span></div>
      <div className="topbar-center"><span className="status-pulse" /> ALL SYSTEMS READY</div>
      <div className="topbar-right">
        <span className="network-state" title={online ? 'Network available' : 'Offline mode'}>{online ? <Wifi size={14} /> : <WifiOff size={14} />}</span>
        <button className="topbar-icon" onClick={() => { updatePreferences({ sound: !preferences.sound }); playUiSound('toggle') }} aria-label={preferences.sound ? 'Mute interface sounds' : 'Enable interface sounds'} title={preferences.sound ? 'Mute interface sounds' : 'Enable interface sounds'}>{preferences.sound ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>
        <button className={`topbar-icon ${popup === 'quick' ? 'is-active' : ''}`} onClick={() => setPopup(popup === 'quick' ? null : 'quick')} aria-label="Quick settings" title="Quick settings"><SlidersHorizontal size={15} /></button>
        <button className="topbar-clock" onClick={onLauncher} aria-label="Open launcher"><strong>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong><small>{now.toLocaleDateString([], { month: 'short', day: 'numeric' })}</small></button>
        <button className={`profile-button ${popup === 'profile' ? 'is-active' : ''}`} onClick={() => setPopup(popup === 'profile' ? null : 'profile')} aria-label="Profile and session menu"><span>R</span><ChevronDown size={11} /></button>
      </div>
    </header>
  )
}

function QuickSettings({ onClose }: { onClose: () => void }) {
  const { preferences, updatePreferences, openApp } = useOS()
  return (
    <section className="popover quick-settings" aria-label="Quick settings">
      <div className="popover-heading"><span>QUICK SETTINGS</span><button onClick={onClose} aria-label="Close quick settings"><X size={14} /></button></div>
      <div className="quick-row"><span><MonitorUp size={15} /> Live motion</span><button className={`switch ${preferences.motion ? 'is-on' : ''}`} role="switch" aria-checked={preferences.motion} onClick={() => updatePreferences({ motion: !preferences.motion })}><i /></button></div>
      <div className="quick-row"><span><Volume2 size={15} /> Interface sound</span><button className={`switch ${preferences.sound ? 'is-on' : ''}`} role="switch" aria-checked={preferences.sound} onClick={() => updatePreferences({ sound: !preferences.sound })}><i /></button></div>
      <label className="quick-slider"><span>Glow intensity <strong>{Math.round(preferences.intensity * 100)}%</strong></span><input type="range" min="0.2" max="1.2" step="0.02" value={preferences.intensity} onChange={event => updatePreferences({ intensity: Number(event.target.value) })} /></label>
      <div className="quick-accents"><span>ACCENT</span><div>{ACCENTS.map(color => <button key={color} className={preferences.accent === color ? 'is-selected' : ''} style={{ background: color }} onClick={() => updatePreferences({ accent: color })} aria-label={`Use ${color} accent`}>{preferences.accent === color && <Check size={12} />}</button>)}</div></div>
      <button className="popover-action" onClick={() => { openApp('settings'); onClose() }}><PanelTop size={14} /> Open all appearance settings</button>
    </section>
  )
}

function ProfileMenu({ onClose, onLauncher }: { onClose: () => void; onLauncher: () => void }) {
  const { username, lock, openApp, showDesktop } = useOS()
  return (
    <section className="popover profile-menu" aria-label="Session menu">
      <div className="profile-card"><span>{username.slice(0, 1).toUpperCase()}</span><div><strong>{username}</strong><small>Local profile</small></div><span className="profile-online">ACTIVE</span></div>
      <button onClick={() => { openApp('settings'); onClose() }}><Settings size={15} /><span>Desktop settings<small>Appearance, account and data</small></span></button>
      <button onClick={() => { showDesktop(); onClose() }}><Grid2X2 size={15} /><span>Show desktop<small>Minimize every open window</small></span></button>
      <button onClick={() => { onLauncher(); onClose() }}><Command size={15} /><span>Command center<small>Search all applications</small></span></button>
      <div className="popover-separator" />
      <button onClick={() => { lock(); onClose() }}><LockKeyhole size={15} /><span>Lock session<small>Return to the access screen</small></span></button>
    </section>
  )
}

function Dock({ onLauncher }: { onLauncher: () => void }) {
  const { windows, activeId, openApp, minimizeApp, showDesktop } = useOS()
  return (
    <nav className="dock-wrap" aria-label="Dock">
      <button className="dock-launcher" onClick={onLauncher} aria-label="Open app launcher" title="Apps · Ctrl K"><Grid2X2 size={20} /></button>
      <div className="dock-apps">
        {APPS.map(app => {
          const Icon = app.icon
          const state = windows[app.id]
          const active = activeId === app.id && !state?.minimized
          return (
            <button key={app.id} className={`dock-app ${active ? 'is-active' : ''} ${state?.open ? 'is-open' : ''}`} style={{ '--app-color': app.color } as React.CSSProperties} onClick={() => active ? minimizeApp(app.id) : openApp(app.id)} aria-label={`${active ? 'Minimize' : 'Open'} ${app.title}`} title={app.title}>
              <Icon size={20} strokeWidth={1.55} /><span className="dock-tooltip">{app.shortTitle}</span><i />
            </button>
          )
        })}
      </div>
      <button className="dock-desktop" onClick={showDesktop} aria-label="Show desktop" title="Show desktop"><span /><span /><span /></button>
    </nav>
  )
}

export default function Layout() {
  const { locked, toast, activeId } = useOS()
  const [launcherOpen, setLauncherOpen] = useState(false)
  const [popup, setPopup] = useState<string | null>(null)
  const closeLauncher = useCallback(() => setLauncherOpen(false), [])
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!locked) setLauncherOpen(value => !value)
      }
      if (event.key === 'Escape') { setLauncherOpen(false); setPopup(null) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [locked])
  if (locked) return null
  return (
    <div className={`os-shell ${activeId ? 'has-active-window' : ''}`}>
      <LiveWallpaper />
      <TopBar onLauncher={() => setLauncherOpen(true)} popup={popup} setPopup={setPopup} />
      <Desktop onOpenLauncher={() => setLauncherOpen(true)} />
      <WindowManager />
      <Dock onLauncher={() => setLauncherOpen(true)} />
      {popup && <button className="popover-dismiss" aria-label="Dismiss menu" onClick={() => setPopup(null)} />}
      {popup === 'quick' && <QuickSettings onClose={() => setPopup(null)} />}
      {popup === 'profile' && <ProfileMenu onClose={() => setPopup(null)} onLauncher={() => setLauncherOpen(true)} />}
      {launcherOpen && <Launcher onClose={closeLauncher} />}
      {toast && <div className="os-toast" role="status" key={toast.id}><span><Bell size={15} /></span><div><strong>{toast.message}</strong>{toast.detail && <small>{toast.detail}</small>}</div></div>}
    </div>
  )
}
