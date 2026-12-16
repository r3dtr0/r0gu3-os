import { useEffect, useState } from 'react'
import { ArrowRight, Eye, EyeOff, Fingerprint, LockKeyhole, ShieldCheck, UserRound } from 'lucide-react'
import LiveWallpaper from '../components/LiveWallpaper'
import { useOS } from './OSContext'

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer)).map(byte => byte.toString(16).padStart(2, '0')).join('')
}

async function verifyPassword(password: string, salt: string, expected: string, iterations: number) {
  if (!window.crypto?.subtle) throw new Error('Web Crypto is unavailable in this browser. Try a current version of Chrome, Edge, Firefox, or Safari.')
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const saltBytes = Uint8Array.from(atob(salt), char => char.charCodeAt(0))
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations }, key, 256)
  const actual = toHex(bits)
  if (actual.length !== expected.length) return false
  let difference = 0
  for (let index = 0; index < actual.length; index++) difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index)
  return difference === 0
}

export function BootScreen({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(onDone, reduced ? 120 : 1250)
    return () => clearTimeout(timer)
  }, [onDone])
  return (
    <div className="boot-screen">
      <div className="boot-mark"><span>R</span><i /></div>
      <div className="boot-wordmark">R0GU3 <span>OS</span></div>
      <div className="boot-status"><span>PERSONAL WEB DESKTOP</span><span>INITIALIZING LOCAL SESSION</span></div>
      <div className="boot-line"><i /></div>
    </div>
  )
}

export default function AccessScreen() {
  const { unlock, username: configuredName } = useOS()
  const config = window.R0GU3_CONFIG || { requireAuth: false, username: 'Guest' }
  const [username, setUsername] = useState(config.username || configuredName)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!config.requireAuth) { unlock(); return }
    setBusy(true)
    setError('')
    try {
      if (username.trim() !== config.username) throw new Error('That username does not match this USB profile.')
      if (!config.passwordHash || !config.salt || !config.iterations) throw new Error('This login profile is incomplete. Reinstall R0GU3 OS to repair it.')
      const valid = await verifyPassword(password, config.salt, config.passwordHash, config.iterations)
      if (!valid) throw new Error('Incorrect password. Try again.')
      setPassword('')
      unlock()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to unlock this profile.')
    } finally { setBusy(false) }
  }

  return (
    <main className="access-screen">
      <LiveWallpaper />
      <div className="access-brand"><div className="brand-symbol"><span>R</span><i /></div><span>R0GU3 <small>OS</small></span></div>
      <section className="access-card">
        <div className="access-card__icon"><Fingerprint size={30} strokeWidth={1.3} /></div>
        <p className="eyebrow">LOCAL PROFILE / USB EDITION</p>
        <h1>{config.requireAuth ? 'Welcome back.' : 'Session locked.'}</h1>
        <p>{config.requireAuth ? `Unlock ${config.username}’s personal desktop.` : 'Your workspace is waiting right where you left it.'}</p>
        <form onSubmit={submit}>
          {config.requireAuth && (
            <>
              <label className="access-field"><UserRound size={16} /><input value={username} onChange={event => setUsername(event.target.value)} autoComplete="username" aria-label="Username" placeholder="Username" /></label>
              <label className="access-field"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" autoFocus aria-label="Password" placeholder="Password" /><button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></label>
            </>
          )}
          {error && <div className="access-error" role="alert">{error}</div>}
          <button className="access-submit" disabled={busy || (config.requireAuth && !password)}>{busy ? 'VERIFYING LOCALLY…' : 'ENTER DESKTOP'}<ArrowRight size={16} /></button>
        </form>
        <div className="access-security"><ShieldCheck size={14} /><span>{config.requireAuth ? 'Password verified locally with PBKDF2-SHA-256. This UI lock does not encrypt files on the USB.' : 'Your open apps remain available in this session.'}</span></div>
      </section>
      <div className="access-footer">OFFLINE READY <span /> NO ACCOUNT SERVERS <span /> YOUR BROWSER, YOUR SESSION</div>
    </main>
  )
}
