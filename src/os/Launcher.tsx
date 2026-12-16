import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Command, LockKeyhole, Search, Settings, X } from 'lucide-react'
import { APPS } from '../data/apps'
import { useOS } from './OSContext'

export default function Launcher({ onClose }: { onClose: () => void }) {
  const { openApp, lock, username } = useOS()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { inputRef.current?.focus() }, [])
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return APPS.filter(app => !needle || `${app.title} ${app.description} ${app.category}`.toLowerCase().includes(needle))
  }, [query])
  const launch = (id: typeof APPS[number]['id']) => { openApp(id); onClose() }
  return (
    <div className="launcher-backdrop" onPointerDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <section className="launcher" role="dialog" aria-modal="true" aria-label="Application launcher">
        <div className="launcher-topline"><span>R0GU3 / COMMAND CENTER</span><button onClick={onClose} aria-label="Close launcher"><X size={16} /></button></div>
        <div className="launcher-search">
          <Search size={21} />
          <input ref={inputRef} value={query} onChange={event => setQuery(event.target.value)} placeholder="Find an app or action…" aria-label="Search applications" onKeyDown={event => { if (event.key === 'Enter' && results[0]) launch(results[0].id); if (event.key === 'Escape') onClose() }} />
          <kbd>ESC</kbd>
        </div>
        <div className="launcher-meta"><span>{query ? `${results.length} MATCHES` : 'ALL APPLICATIONS'}</span><span>Signed in as {username}</span></div>
        <div className="launcher-grid">
          {results.map(app => {
            const Icon = app.icon
            return (
              <button key={app.id} className="launcher-app" onClick={() => launch(app.id)}>
                <span className="launcher-app__icon" style={{ '--app-color': app.color } as React.CSSProperties}><Icon size={22} strokeWidth={1.55} /></span>
                <span><strong>{app.title}</strong><small>{app.description}</small></span>
                <ArrowRight size={14} />
              </button>
            )
          })}
          {!results.length && <div className="launcher-empty"><Search size={26} /><strong>No apps found</strong><span>Try “notes”, “color”, or “utilities”.</span></div>}
        </div>
        <div className="launcher-footer">
          <span><Command size={12} /> K to open anywhere</span>
          <div>
            <button onClick={() => launch('settings')}><Settings size={13} /> Preferences</button>
            <button onClick={() => { lock(); onClose() }}><LockKeyhole size={13} /> Lock session</button>
          </div>
        </div>
      </section>
    </div>
  )
}
