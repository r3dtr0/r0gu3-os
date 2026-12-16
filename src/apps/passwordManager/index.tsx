import { useMemo, useRef, useState } from 'react'
import { Check, Copy, Eye, EyeOff, KeyRound, Lock, Plus, RefreshCw, Search, Shield, Trash2, Unlock, X } from 'lucide-react'

interface PasswordEntry { id: string; service: string; username: string; password: string; notes: string; createdAt: number }
interface VaultEnvelope { version: 2; salt: string; iterations: number; iv: string; cipher: string }
const STORAGE_KEY = 'rogue_passwords'
const ITERATIONS = 250000
const encoder = new TextEncoder()
const decoder = new TextDecoder()

function base64(bytes: Uint8Array) {
  let value = ''
  bytes.forEach(byte => { value += String.fromCharCode(byte) })
  return btoa(value)
}
function bytes(value: string) { return Uint8Array.from(atob(value), char => char.charCodeAt(0)) }
function id() { const values = crypto.getRandomValues(new Uint8Array(12)); return base64(values).replace(/[+/=]/g, '') }
async function deriveKey(password: string, salt: Uint8Array, iterations: number) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
async function encryptVault(entries: PasswordEntry[], key: CryptoKey, salt: string): Promise<VaultEnvelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(entries)))
  return { version: 2, salt, iterations: ITERATIONS, iv: base64(iv), cipher: base64(new Uint8Array(cipher)) }
}
function generatePassword(length = 20) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_+-='
  const values = crypto.getRandomValues(new Uint32Array(length))
  return Array.from(values, value => chars[value % chars.length]).join('')
}

export default function PasswordManager() {
  const stored = useMemo(() => {
    try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); return value?.version === 2 ? value as VaultEnvelope : null } catch { return null }
  }, [])
  const [mode, setMode] = useState<'setup' | 'unlock'>(stored ? 'unlock' : 'setup')
  const [envelope, setEnvelope] = useState<VaultEnvelope | null>(stored)
  const [unlocked, setUnlocked] = useState(false)
  const [entries, setEntries] = useState<PasswordEntry[]>([])
  const [master, setMaster] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [visible, setVisible] = useState<Set<string>>(new Set())
  const [copied, setCopied] = useState('')
  const [generated, setGenerated] = useState('')
  const [form, setForm] = useState({ service: '', username: '', password: '', notes: '' })
  const keyRef = useRef<CryptoKey | null>(null)

  const openVault = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (!crypto?.subtle) { setError('Web Crypto is required. Open R0GU3 OS in a current browser.'); return }
    if (mode === 'setup') {
      if (master.length < 8) { setError('Use at least 8 characters for your master password.'); return }
      if (master !== confirmation) { setError('The passwords do not match.'); return }
      setBusy(true)
      try {
        const salt = base64(crypto.getRandomValues(new Uint8Array(16)))
        const key = await deriveKey(master, bytes(salt), ITERATIONS)
        const nextEnvelope = await encryptVault([], key, salt)
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEnvelope))
        keyRef.current = key
        setEnvelope(nextEnvelope)
        setEntries([])
        setUnlocked(true)
        setMaster(''); setConfirmation('')
      } catch { setError('The encrypted vault could not be created in this browser.') }
      finally { setBusy(false) }
      return
    }
    if (!envelope) return
    setBusy(true)
    try {
      const key = await deriveKey(master, bytes(envelope.salt), envelope.iterations)
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(envelope.iv) }, key, bytes(envelope.cipher))
      const parsed = JSON.parse(decoder.decode(plain))
      if (!Array.isArray(parsed)) throw new Error('Invalid vault')
      keyRef.current = key
      setEntries(parsed)
      setUnlocked(true)
      setMaster('')
    } catch { setError('Unable to unlock. Check your master password and try again.') }
    finally { setBusy(false) }
  }

  const persist = async (next: PasswordEntry[]) => {
    if (!keyRef.current || !envelope) return
    const nextEnvelope = await encryptVault(next, keyRef.current, envelope.salt)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEnvelope))
    setEnvelope(nextEnvelope)
    setEntries(next)
  }
  const addEntry = async () => {
    if (!form.service.trim() || !form.password) return
    const entry = { ...form, service: form.service.trim(), id: id(), createdAt: Date.now() }
    await persist([entry, ...entries])
    setForm({ service: '', username: '', password: '', notes: '' })
    setShowAdd(false)
  }
  const copy = async (value: string, key: string) => {
    try { await navigator.clipboard.writeText(value); setCopied(key); setTimeout(() => setCopied(''), 1400) } catch { setError('Clipboard access was blocked. Select and copy the value manually.') }
  }
  const lockVault = () => { keyRef.current = null; setEntries([]); setUnlocked(false); setMode('unlock'); setVisible(new Set()); setShowAdd(false) }
  const filtered = entries.filter(entry => `${entry.service} ${entry.username} ${entry.notes}`.toLowerCase().includes(search.toLowerCase()))

  if (!unlocked) return (
    <div className="h-full overflow-auto flex items-center justify-center p-5" style={{ background: 'radial-gradient(circle at 50% 20%, rgba(101,251,210,.07), transparent 45%), var(--bg-secondary)' }}>
      <form onSubmit={openVault} className="w-full max-w-sm rounded-2xl border p-7 shadow-2xl" style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border-subtle)' }}>
        <div className="w-14 h-14 mx-auto mb-5 rounded-full grid place-items-center" style={{ color: 'var(--accent)', background: 'color-mix(in srgb, var(--accent) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)' }}><Shield size={26} /></div>
        <p className="text-center text-[8px] tracking-[.16em] font-mono" style={{ color: 'var(--accent)' }}>AES-GCM / LOCAL VAULT</p>
        <h2 className="text-xl font-semibold text-center mt-2">{mode === 'setup' ? 'Create your vault.' : 'Welcome back.'}</h2>
        <p className="text-[10px] text-center mt-2 mb-5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>{mode === 'setup' ? 'Choose a master password. It is never saved; only you can decrypt these entries.' : 'Enter your master password to decrypt this browser’s vault.'}</p>
        <label className="block text-[9px] mb-2" style={{ color: 'var(--text-secondary)' }}>Master password<input autoFocus type="password" value={master} onChange={event => setMaster(event.target.value)} autoComplete={mode === 'setup' ? 'new-password' : 'current-password'} className="w-full mt-1.5 rounded-md px-3 py-2.5 text-xs border outline-none" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }} /></label>
        {mode === 'setup' && <label className="block text-[9px] mb-2" style={{ color: 'var(--text-secondary)' }}>Confirm password<input type="password" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="new-password" className="w-full mt-1.5 rounded-md px-3 py-2.5 text-xs border outline-none" style={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }} /></label>}
        {error && <p role="alert" className="text-[9px] p-2.5 rounded mb-2" style={{ color: '#ff9ba8', background: '#ff718510' }}>{error}</p>}
        <button disabled={busy || !master} className="w-full mt-3 py-2.5 rounded-md text-xs font-semibold" style={{ background: 'var(--accent)', color: '#04130f' }}>{busy ? 'Deriving encryption key…' : mode === 'setup' ? 'Create encrypted vault' : <span className="inline-flex items-center gap-2"><Unlock size={13} /> Unlock vault</span>}</button>
        <p className="text-[8px] mt-4 text-center leading-relaxed" style={{ color: 'var(--text-muted)' }}>There is no recovery service. Exporting your R0GU3 profile keeps this vault encrypted.</p>
        {mode === 'unlock' && <button type="button" onClick={() => { setMode('setup'); setError('Creating a new vault replaces the existing encrypted data.') }} className="block mx-auto mt-3 text-[8px] underline" style={{ color: 'var(--text-muted)' }}>Forgot it? Create a new vault</button>}
      </form>
    </div>
  )

  return (
    <div className="flex h-full overflow-hidden" style={{ background: 'var(--bg-secondary)' }}>
      <aside className="w-60 flex flex-col border-r flex-shrink-0 max-sm:hidden" style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-tertiary)' }}>
        <div className="p-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}><Shield size={19} style={{ color: 'var(--accent)' }} /><h2 className="text-sm font-semibold mt-2">PassVault</h2><p className="text-[9px] mt-1" style={{ color: 'var(--text-muted)' }}>{entries.length} encrypted entries</p></div>
        <div className="p-4"><h3 className="text-[8px] uppercase tracking-wider mb-3" style={{ color: 'var(--text-muted)' }}>Secure generator</h3><div className="min-h-14 p-2.5 rounded border break-all text-[10px] font-mono" style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-secondary)', color: 'var(--accent)' }}>{generated || 'Generate a unique password'}</div><div className="flex gap-2 mt-2"><button onClick={() => setGenerated(generatePassword())} className="flex-1 py-2 rounded text-[9px]" style={{ background: 'var(--accent)', color: '#04130f' }}><RefreshCw size={11} className="inline mr-1" />Generate</button>{generated && <button onClick={() => copy(generated, 'generated')} className="px-2 rounded border" style={{ borderColor: 'var(--border-subtle)' }}>{copied === 'generated' ? <Check size={12} /> : <Copy size={12} />}</button>}</div></div>
        <div className="mt-auto p-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}><button onClick={lockVault} className="w-full flex items-center justify-center gap-2 py-2 rounded text-[9px] hover:bg-white/5" style={{ color: 'var(--text-secondary)' }}><Lock size={12} /> Lock & clear memory</button></div>
      </aside>
      <main className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center gap-3 px-5 py-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}><div className="flex items-center rounded-md px-3 py-2 border flex-1 max-w-sm" style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border-subtle)' }}><Search size={13} className="mr-2" style={{ color: 'var(--text-muted)' }} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search encrypted entries…" className="bg-transparent outline-none text-xs flex-1 min-w-0" /></div><button onClick={() => setShowAdd(value => !value)} className="flex items-center gap-1.5 px-3 py-2 rounded-md text-[10px]" style={{ background: 'var(--accent)', color: '#04130f' }}><Plus size={13} /> Add entry</button><button onClick={lockVault} className="sm:hidden p-2" title="Lock vault"><Lock size={14} /></button></div>
        {showAdd && <div className="p-4 border-b grid grid-cols-2 gap-2" style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-tertiary)' }}><input value={form.service} onChange={event => setForm({ ...form, service: event.target.value })} placeholder="Service" className="rounded px-3 py-2 text-xs border bg-transparent outline-none" style={{ borderColor: 'var(--border-subtle)' }} /><input value={form.username} onChange={event => setForm({ ...form, username: event.target.value })} placeholder="Username / email" className="rounded px-3 py-2 text-xs border bg-transparent outline-none" style={{ borderColor: 'var(--border-subtle)' }} /><div className="col-span-2 flex gap-2"><input type="text" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} placeholder="Password" className="flex-1 rounded px-3 py-2 text-xs border bg-transparent outline-none font-mono" style={{ borderColor: 'var(--border-subtle)' }} /><button onClick={() => setForm({ ...form, password: generatePassword() })} className="px-3 rounded border" style={{ borderColor: 'var(--border-subtle)' }} title="Generate password"><KeyRound size={13} /></button></div><input value={form.notes} onChange={event => setForm({ ...form, notes: event.target.value })} placeholder="Notes (optional)" className="col-span-2 rounded px-3 py-2 text-xs border bg-transparent outline-none" style={{ borderColor: 'var(--border-subtle)' }} /><div className="col-span-2 flex gap-2"><button onClick={addEntry} disabled={!form.service || !form.password} className="px-4 py-2 rounded text-[10px]" style={{ background: 'var(--accent)', color: '#04130f' }}>Encrypt & save</button><button onClick={() => setShowAdd(false)} className="p-2" style={{ color: 'var(--text-muted)' }}><X size={13} /></button></div></div>}
        <div className="flex-1 overflow-y-auto">{filtered.map(entry => { const shown = visible.has(entry.id); return <div key={entry.id} className="flex items-center gap-3 px-5 py-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}><div className="w-9 h-9 rounded-lg grid place-items-center flex-shrink-0 text-[10px] font-bold" style={{ background: 'var(--bg-elevated)', color: 'var(--accent)' }}>{entry.service.slice(0, 2).toUpperCase()}</div><div className="flex-1 min-w-0"><p className="text-xs font-medium truncate">{entry.service}</p><p className="text-[9px] truncate" style={{ color: 'var(--text-muted)' }}>{entry.username || 'No username'}</p></div><span className="text-[10px] px-2 py-1.5 rounded border font-mono max-md:hidden" style={{ borderColor: 'var(--border-subtle)', color: shown ? 'var(--accent)' : 'var(--text-muted)', minWidth: 120, textAlign: 'center' }}>{shown ? entry.password : '••••••••••••'}</span><button onClick={() => setVisible(current => { const next = new Set(current); if (next.has(entry.id)) next.delete(entry.id); else next.add(entry.id); return next })} className="p-1.5" title={shown ? 'Hide password' : 'Show password'}>{shown ? <EyeOff size={13} /> : <Eye size={13} />}</button><button onClick={() => copy(entry.password, entry.id)} className="p-1.5" title="Copy password">{copied === entry.id ? <Check size={13} style={{ color: 'var(--accent)' }} /> : <Copy size={13} />}</button><button onClick={() => persist(entries.filter(item => item.id !== entry.id))} className="p-1.5" title="Delete entry"><Trash2 size={13} style={{ color: '#c68189' }} /></button></div> })}{!filtered.length && <div className="h-full flex flex-col items-center justify-center p-8 text-center" style={{ color: 'var(--text-muted)' }}><Shield size={28} /><strong className="text-xs mt-3" style={{ color: 'var(--text-secondary)' }}>{entries.length ? 'No matching entries' : 'Your encrypted vault is empty'}</strong><p className="text-[9px] mt-2">Add an entry or generate a unique password to get started.</p></div>}</div>
      </main>
    </div>
  )
}
