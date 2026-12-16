import { useEffect, useRef, useState } from 'react'
import {
  Check, ChevronRight, Code2, Download, HardDrive, Info, LockKeyhole,
  Monitor, Palette, RefreshCw, ShieldCheck, SlidersHorizontal, Sparkles,
  Upload, User, Volume2, Wifi, WifiOff, Zap, RotateCcw, Trash2, Settings as SettingsIcon,
} from 'lucide-react'
import { PRODUCTIVITY_APPS } from '../data/apps'
import { DEFAULT_PREFERENCES, useOS, type PerformanceMode, type WallpaperStyle } from '../os/OSContext'

const TABS = [
  { id: 'about', label: 'About', icon: Info },
  { id: 'display', label: 'Appearance', icon: Monitor },
  { id: 'sound', label: 'Sound', icon: Volume2 },
  { id: 'account', label: 'Account', icon: User },
  { id: 'storage', label: 'Storage & data', icon: HardDrive },
  { id: 'network', label: 'Network', icon: Wifi },
  { id: 'system', label: 'System', icon: SettingsIcon },
]
const ACCENTS = ['#65fbd2', '#51d8ff', '#a98bff', '#ff71ce', '#ffbd59', '#ff7185']

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="settings-heading"><span>{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
}

function AboutSection() {
  const { openApp } = useOS()
  return (
    <div className="settings-section about-section">
      <div className="about-hero">
        <div className="about-orbit" aria-hidden="true"><span /><span /><i>R</i></div>
        <p className="eyebrow">PERSONAL WEB DESKTOP / VERSION 5</p>
        <h1>A little operating system<br />for your <em>everyday.</em></h1>
        <p>R0GU3 OS brings ten focused tools into one vivid, offline-ready space. No sign-up. No cloud required. Just open it and make yourself at home.</p>
        <div className="about-stats"><span><strong>10</strong> useful apps</span><span><strong>100%</strong> local interface</span><span><strong>0</strong> required accounts</span></div>
      </div>
      <div className="about-principles">
        <div><Sparkles size={17} /><strong>Alive, not distracting</strong><p>A responsive GPU wallpaper sits behind clear, readable tools.</p></div>
        <div><ShieldCheck size={17} /><strong>Local by design</strong><p>Your notes and preferences stay in the current browser profile.</p></div>
        <div><Zap size={17} /><strong>Ready to move</strong><p>Run from a USB drive or install as an app on a modern browser.</p></div>
      </div>
      <div className="settings-subheading"><span>THE APPLICATION COLLECTION</span><small>Click any app to open it</small></div>
      <div className="about-apps">
        {PRODUCTIVITY_APPS.map(app => {
          const Icon = app.icon
          return <button key={app.id} onClick={() => openApp(app.id)}><span style={{ color: app.color, background: `${app.color}14` }}><Icon size={18} /></span><div><strong>{app.title}</strong><small>{app.description}</small></div><ChevronRight size={14} /></button>
        })}
      </div>
      <div className="about-tech"><span><Code2 size={13} /> React 19 + TypeScript</span><span><Palette size={13} /> WebGL2 + CSS glass</span><span>BUILD 5.0 / PRESENTATION</span></div>
    </div>
  )
}

function Toggle({ value, onChange, label }: { value: boolean; onChange: (value: boolean) => void; label: string }) {
  return <button className={`switch ${value ? 'is-on' : ''}`} role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}><i /></button>
}

function RangeSetting({ label, value, min, max, step, display, onChange }: { label: string; value: number; min: number; max: number; step: number; display: string; onChange: (value: number) => void }) {
  return <label className="range-setting"><span>{label}<strong>{display}</strong></span><input type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} /><small><span>SUBTLE</span><span>EXPRESSIVE</span></small></label>
}

function DisplaySection() {
  const { preferences, updatePreferences, resetPreferences } = useOS()
  return (
    <div className="settings-section">
      <SectionHeading eyebrow="PERSONALIZATION" title="Make it feel like yours." description="Every control updates the desktop immediately and is saved in this browser." />
      <div className="setting-block"><div className="setting-label"><span>Wallpaper</span><small>Procedurally rendered on your device</small></div><div className="wallpaper-options">{(['aurora', 'nebula', 'horizon'] as WallpaperStyle[]).map(style => <button key={style} className={`wallpaper-option wallpaper-option--${style} ${preferences.wallpaper === style ? 'is-selected' : ''}`} onClick={() => updatePreferences({ wallpaper: style })}><i /><span>{style}</span>{preferences.wallpaper === style && <Check size={13} />}</button>)}</div></div>
      <div className="setting-block"><div className="setting-label"><span>Accent color</span><small>Used for focus, light and important actions</small></div><div className="accent-options">{ACCENTS.map(color => <button key={color} className={preferences.accent === color ? 'is-selected' : ''} style={{ '--swatch': color } as React.CSSProperties} onClick={() => updatePreferences({ accent: color })} aria-label={`Use ${color} accent`}><i />{preferences.accent === color && <Check size={14} />}</button>)}</div></div>
      <div className="setting-block setting-sliders"><RangeSetting label="Wallpaper intensity" value={preferences.intensity} min={0.2} max={1.2} step={0.02} display={`${Math.round(preferences.intensity * 100)}%`} onChange={intensity => updatePreferences({ intensity })} /><RangeSetting label="Motion speed" value={preferences.speed} min={0.1} max={1.4} step={0.05} display={`${preferences.speed.toFixed(2)}×`} onChange={speed => updatePreferences({ speed })} /><RangeSetting label="Glass depth" value={preferences.blur} min={4} max={42} step={1} display={`${preferences.blur}px`} onChange={blur => updatePreferences({ blur })} /></div>
      <div className="setting-block"><div className="setting-row"><span><strong>Live motion</strong><small>Pause ambient animation for a still desktop</small></span><Toggle value={preferences.motion} onChange={motion => updatePreferences({ motion })} label="Live motion" /></div><div className="setting-row"><span><strong>Compact interface</strong><small>Tighten spacing in the desktop shell</small></span><Toggle value={preferences.density === 'compact'} onChange={compact => updatePreferences({ density: compact ? 'compact' : 'comfortable' })} label="Compact interface" /></div></div>
      <div className="setting-block"><div className="setting-label"><span>Render quality</span><small>Lower quality saves battery on portable devices</small></div><div className="segmented-control">{(['saver', 'balanced', 'ultra'] as PerformanceMode[]).map(mode => <button key={mode} className={preferences.performance === mode ? 'is-selected' : ''} onClick={() => updatePreferences({ performance: mode })}>{mode}</button>)}</div></div>
      <button className="text-action" onClick={resetPreferences}><RotateCcw size={14} /> Restore default appearance</button>
    </div>
  )
}

function SoundSection() {
  const { preferences, updatePreferences, playUiSound } = useOS()
  return <div className="settings-section"><SectionHeading eyebrow="AUDIO FEEDBACK" title="Quiet by design." description="Short, synthesized cues provide feedback without downloading audio or interrupting your music." /><div className="setting-block"><div className="setting-row"><span><strong>Interface sounds</strong><small>Window, launcher and toggle feedback</small></span><Toggle value={preferences.sound} onChange={sound => updatePreferences({ sound })} label="Interface sounds" /></div><RangeSetting label="Cue volume" value={preferences.volume} min={0} max={1} step={0.05} display={`${Math.round(preferences.volume * 100)}%`} onChange={volume => updatePreferences({ volume })} /><button className="secondary-button" onClick={() => playUiSound('open')} disabled={!preferences.sound || preferences.volume === 0}><Volume2 size={14} /> Play test cue</button></div><div className="honest-note"><Info size={16} /><p>Sound is generated locally with the Web Audio API. Your browser may require one interaction before audio can play.</p></div></div>
}

function AccountSection() {
  const { username, lock } = useOS()
  const config = window.R0GU3_CONFIG
  return <div className="settings-section"><SectionHeading eyebrow="LOCAL IDENTITY" title={`Hello, ${username}.`} description="This profile belongs to the current installation. It never contacts an account server." /><div className="account-card"><div className="account-avatar">{username.slice(0, 1).toUpperCase()}</div><div><strong>{username}</strong><span>{config?.requireAuth ? 'USB password profile' : 'Open desktop profile'}</span></div><span className="account-badge">LOCAL</span></div><div className="setting-block"><div className="setting-row"><span><strong>Session access</strong><small>{config?.requireAuth ? 'A password is required each time this USB desktop reloads.' : 'This preview does not require a password. The USB installer can add one.'}</small></span><LockKeyhole size={18} /></div><button className="secondary-button" onClick={lock}><LockKeyhole size={14} /> Lock this session</button></div><div className="honest-note"><ShieldCheck size={17} /><p>The optional USB login is a user-interface lock using a salted PBKDF2 hash. It is not full-disk encryption and cannot prevent someone from inspecting static files on the drive.</p></div></div>
}

function formatBytes(bytes: number) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / Math.pow(1024, index)).toFixed(index ? 1 : 0)} ${units[index]}`
}

function collectProfile() {
  const data: Record<string, string> = {}
  for (let index = 0; index < localStorage.length; index++) {
    const key = localStorage.key(index)
    if (key && (key.startsWith('rogue_') || key.startsWith('r0gu3_'))) data[key] = localStorage.getItem(key) || ''
  }
  return data
}

function StorageSection() {
  const { notify } = useOS()
  const inputRef = useRef<HTMLInputElement>(null)
  const [usage, setUsage] = useState<{ usage?: number; quota?: number }>({})
  const [importReady, setImportReady] = useState(false)
  const localBytes = new Blob([JSON.stringify(collectProfile())]).size
  useEffect(() => { navigator.storage?.estimate().then(setUsage).catch(() => {}) }, [])
  const exportProfile = () => {
    const payload = { product: 'R0GU3 OS', schema: 1, exportedAt: new Date().toISOString(), data: collectProfile() }
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `R0GU3-profile-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    notify('Profile exported', 'Keep the JSON file somewhere you trust.')
  }
  const importProfile = async (file?: File) => {
    if (!file) return
    try {
      const payload = JSON.parse(await file.text())
      if (payload.product !== 'R0GU3 OS' || payload.schema !== 1 || !payload.data || typeof payload.data !== 'object') throw new Error('Choose a valid R0GU3 OS profile export.')
      for (const [key, value] of Object.entries(payload.data)) {
        if ((key.startsWith('rogue_') || key.startsWith('r0gu3_')) && typeof value === 'string') localStorage.setItem(key, value)
      }
      setImportReady(true)
      notify('Profile imported', 'Reload the workspace to apply every app’s data.')
    } catch (error) { notify('Import could not finish', error instanceof Error ? error.message : 'The file is not valid.') }
    if (inputRef.current) inputRef.current.value = ''
  }
  return <div className="settings-section"><SectionHeading eyebrow="PORTABLE WORKSPACE" title="Your data, in your hands." description="Export a profile before moving browsers or computers. Nothing silently syncs or writes back to the USB." /><div className="storage-meter"><div><HardDrive size={22} /><span><strong>{formatBytes(localBytes)}</strong><small>R0GU3 local data</small></span></div><div className="storage-track"><i style={{ width: `${Math.min(100, Math.max(2, localBytes / 50000))}%` }} /></div><p>{usage.quota ? `${formatBytes(usage.usage || 0)} used of approximately ${formatBytes(usage.quota)} available to this browser origin.` : 'Browser storage estimates are unavailable here. Local app data is still accessible below.'}</p></div><div className="data-actions"><button onClick={exportProfile}><Download size={20} /><span><strong>Export profile</strong><small>Download settings and app data as JSON</small></span><ChevronRight size={15} /></button><button onClick={() => inputRef.current?.click()}><Upload size={20} /><span><strong>Import profile</strong><small>Restore a previous R0GU3 export</small></span><ChevronRight size={15} /></button><input ref={inputRef} type="file" accept="application/json,.json" hidden onChange={event => importProfile(event.target.files?.[0])} /></div>{importReady && <button className="primary-button" onClick={() => location.reload()}><RefreshCw size={14} /> Reload workspace to finish import</button>}<div className="honest-note"><Info size={16} /><p>Browser storage is tied to this browser, device, and origin. A file:// USB session and a hosted preview normally have separate storage. Export and import to move your work.</p></div></div>
}

function NetworkSection() {
  const { notify } = useOS()
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => { const update = () => setOnline(navigator.onLine); window.addEventListener('online', update); window.addEventListener('offline', update); return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) } }, [])
  return <div className="settings-section"><SectionHeading eyebrow="CONNECTIVITY" title={online ? 'The network is available.' : 'Offline is still useful.'} description="Local tools do not require a connection. Web content and external links do." /><div className="network-card"><span className={online ? 'is-online' : ''}>{online ? <Wifi size={26} /> : <WifiOff size={26} />}</span><div><strong>{online ? 'Browser reports online' : 'Browser reports offline'}</strong><small>{online ? 'External sites may still apply their own restrictions.' : 'Notes, tasks, colors, JSON and hashes remain available.'}</small></div></div><button className="secondary-button" onClick={() => { setOnline(navigator.onLine); notify('Network status refreshed', navigator.onLine ? 'Your browser reports a network connection.' : 'No network connection is currently reported.') }}><RefreshCw size={14} /> Check browser status</button><div className="honest-note"><Info size={16} /><p>Web Browser uses sandboxed embeds. Many websites refuse to be framed by another page; open those sites directly in a normal browser tab instead.</p></div></div>
}

function SystemSection() {
  const { preferences, resetPreferences, notify } = useOS()
  const [confirmReset, setConfirmReset] = useState(false)
  const resetWorkspace = () => {
    const keys = Object.keys(collectProfile())
    keys.forEach(key => localStorage.removeItem(key))
    location.reload()
  }
  return <div className="settings-section"><SectionHeading eyebrow="SYSTEM DETAILS" title="Simple under the surface." description="A static web desktop with no backend, native shell access, or invisible host integration." /><div className="system-details"><div><span>Version</span><strong>R0GU3 OS 5.0 · Presentation</strong></div><div><span>Renderer</span><strong>{window.__R0GU3_GPU__ || 'WebGL2 initializing'}</strong></div><div><span>Application framework</span><strong>React 19 · TypeScript · Vite</strong></div><div><span>Current quality</span><strong>{preferences.performance} / {preferences.motion ? 'live motion' : 'still frame'}</strong></div><div><span>Execution boundary</span><strong>Your browser’s security sandbox</strong></div><div><span>Host file access</span><strong>None without an explicit browser action</strong></div></div><div className="system-actions"><button className="secondary-button" onClick={() => { resetPreferences(); notify('Appearance restored', 'Default colors, motion and glass settings are active.') }}><RotateCcw size={14} /> Reset appearance</button><button className="secondary-button" onClick={() => notify('Offline usage', 'Local tools need no network. External websites and online embeds still need internet.') }><Download size={14} /> Offline usage details</button></div>{!confirmReset ? <button className="danger-text-button" onClick={() => setConfirmReset(true)}><Trash2 size={14} /> Reset local workspace…</button> : <div className="reset-confirm"><strong>Erase local R0GU3 data?</strong><p>This removes notes, tasks, calendar events, app settings and preferences from this browser. Export first if you need a copy.</p><div><button onClick={() => setConfirmReset(false)}>Cancel</button><button onClick={resetWorkspace}>Erase and reload</button></div></div>}<div className="honest-note"><ShieldCheck size={16} /><p>R0GU3 OS cannot execute shell commands, silently read host files, or write to your USB. Browser security is the isolation boundary; keep your browser updated.</p></div><span className="default-version">Default accent: {DEFAULT_PREFERENCES.accent}</span></div>
}

export default function Settings() {
  const [activeTab, setActiveTab] = useState('about')
  const ActiveIcon = TABS.find(tab => tab.id === activeTab)?.icon || Info
  const content = activeTab === 'about' ? <AboutSection /> : activeTab === 'display' ? <DisplaySection /> : activeTab === 'sound' ? <SoundSection /> : activeTab === 'account' ? <AccountSection /> : activeTab === 'storage' ? <StorageSection /> : activeTab === 'network' ? <NetworkSection /> : <SystemSection />
  return (
    <div className="settings-app">
      <aside className="settings-sidebar"><div className="settings-title"><SlidersHorizontal size={16} /><span>Settings<small>R0GU3 OS / CONTROL</small></span></div><nav>{TABS.map(tab => { const Icon = tab.icon; return <button key={tab.id} className={activeTab === tab.id ? 'is-active' : ''} onClick={() => setActiveTab(tab.id)}><Icon size={15} /><span>{tab.label}</span><ChevronRight size={12} /></button> })}</nav><div className="settings-sidebar-foot"><span className="status-pulse" /> LOCAL & READY</div></aside>
      <div className="settings-mobile-tabs">{TABS.map(tab => { const Icon = tab.icon; return <button key={tab.id} className={activeTab === tab.id ? 'is-active' : ''} onClick={() => setActiveTab(tab.id)} aria-label={tab.label}><Icon size={15} /></button> })}</div>
      <main className="settings-content"><div className="settings-mobile-title"><ActiveIcon size={16} />{TABS.find(tab => tab.id === activeTab)?.label}</div>{content}</main>
    </div>
  )
}
