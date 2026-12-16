import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { APP_BY_ID, APP_BY_PATH, type AppId } from '../data/apps'

export type WallpaperStyle = 'aurora' | 'nebula' | 'horizon'
export type PerformanceMode = 'saver' | 'balanced' | 'ultra'
export interface Preferences {
  accent: string
  wallpaper: WallpaperStyle
  intensity: number
  speed: number
  blur: number
  motion: boolean
  performance: PerformanceMode
  sound: boolean
  volume: number
  density: 'comfortable' | 'compact'
}

export const DEFAULT_PREFERENCES: Preferences = {
  accent: '#65fbd2', wallpaper: 'aurora', intensity: 0.82, speed: 0.65,
  blur: 28, motion: true, performance: 'balanced', sound: true, volume: 0.35,
  density: 'comfortable',
}

export interface WindowState {
  id: AppId
  open: boolean
  minimized: boolean
  maximized: boolean
  z: number
  x: number
  y: number
  width: number
  height: number
}

interface ToastMessage { id: number; message: string; detail?: string }
interface OSContextValue {
  preferences: Preferences
  updatePreferences: (patch: Partial<Preferences>) => void
  resetPreferences: () => void
  windows: Partial<Record<AppId, WindowState>>
  activeId: AppId | null
  openApp: (id: AppId) => void
  closeApp: (id: AppId) => void
  minimizeApp: (id: AppId) => void
  toggleMaximize: (id: AppId) => void
  focusApp: (id: AppId) => void
  moveWindow: (id: AppId, x: number, y: number) => void
  resizeWindow: (id: AppId, width: number, height: number) => void
  showDesktop: () => void
  lock: () => void
  unlock: () => void
  locked: boolean
  username: string
  toast: ToastMessage | null
  notify: (message: string, detail?: string) => void
  playUiSound: (kind?: 'open' | 'close' | 'toggle') => void
}

const OSContext = createContext<OSContextValue | null>(null)
const STORAGE_KEY = 'r0gu3_preferences_v5'

function loadPreferences(): Preferences {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
    return { ...DEFAULT_PREFERENCES, ...stored }
  } catch { return DEFAULT_PREFERENCES }
}

export function OSProvider({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const config = window.R0GU3_CONFIG || { requireAuth: false, username: 'Guest' }
  const [preferences, setPreferences] = useState<Preferences>(loadPreferences)
  const [windows, setWindows] = useState<Partial<Record<AppId, WindowState>>>({})
  const [activeId, setActiveId] = useState<AppId | null>(null)
  const [locked, setLocked] = useState(Boolean(config.requireAuth))
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const zRef = useRef(20)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const audioRef = useRef<AudioContext | null>(null)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences)) } catch { /* storage may be disabled */ }
    const root = document.documentElement
    root.style.setProperty('--accent', preferences.accent)
    root.style.setProperty('--glass-blur', `${preferences.blur}px`)
    root.dataset.density = preferences.density
    root.dataset.motion = preferences.motion ? 'on' : 'off'
  }, [preferences])

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    audioRef.current?.close().catch(() => {})
  }, [])

  const updatePreferences = useCallback((patch: Partial<Preferences>) => {
    setPreferences(current => ({ ...current, ...patch }))
  }, [])

  const resetPreferences = useCallback(() => setPreferences(DEFAULT_PREFERENCES), [])

  const playUiSound = useCallback((kind: 'open' | 'close' | 'toggle' = 'toggle') => {
    if (!preferences.sound || preferences.volume <= 0) return
    try {
      const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioContextClass) return
      const audio = audioRef.current || new AudioContextClass()
      audioRef.current = audio
      const oscillator = audio.createOscillator()
      const gain = audio.createGain()
      const now = audio.currentTime
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(kind === 'open' ? 420 : kind === 'close' ? 260 : 340, now)
      oscillator.frequency.exponentialRampToValueAtTime(kind === 'open' ? 640 : 220, now + 0.075)
      gain.gain.setValueAtTime(preferences.volume * 0.055, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09)
      oscillator.connect(gain).connect(audio.destination)
      oscillator.start(now)
      oscillator.stop(now + 0.1)
    } catch { /* audio feedback is optional */ }
  }, [preferences.sound, preferences.volume])

  const notify = useCallback((message: string, detail?: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), message, detail })
    toastTimer.current = setTimeout(() => setToast(null), 3600)
  }, [])

  const focusApp = useCallback((id: AppId) => {
    zRef.current += 1
    setWindows(current => ({
      ...current,
      [id]: current[id] ? { ...current[id]!, minimized: false, z: zRef.current } : current[id],
    }))
    setActiveId(id)
  }, [])

  const openApp = useCallback((id: AppId) => {
    const app = APP_BY_ID[id]
    if (!app) return
    zRef.current += 1
    setWindows(current => {
      const existing = current[id]
      if (existing) return { ...current, [id]: { ...existing, open: true, minimized: false, z: zRef.current } }
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      const width = Math.min(app.width, Math.max(320, viewportWidth - 56))
      const height = Math.min(app.height, Math.max(420, viewportHeight - 150))
      const openCount = Object.values(current).filter(item => item?.open).length
      const offset = (openCount % 5) * 24
      return {
        ...current,
        [id]: {
          id, open: true, minimized: false, maximized: false, z: zRef.current,
          width, height,
          x: Math.max(18, (viewportWidth - width) / 2 + offset - 36),
          y: Math.max(52, (viewportHeight - height) / 2 + offset - 26),
        },
      }
    })
    setActiveId(id)
    playUiSound('open')
    if (location.pathname !== app.path) navigate(app.path)
  }, [location.pathname, navigate, playUiSound])

  const closeApp = useCallback((id: AppId) => {
    setWindows(current => {
      const next = { ...current, [id]: current[id] ? { ...current[id]!, open: false, minimized: false } : current[id] }
      if (activeId === id) {
        const nextActive = Object.values(next)
          .filter((item): item is WindowState => Boolean(item?.open && !item.minimized && item.id !== id))
          .sort((a, b) => b.z - a.z)[0]
        setActiveId(nextActive?.id || null)
        navigate(nextActive ? APP_BY_ID[nextActive.id].path : '/')
      }
      return next
    })
    playUiSound('close')
  }, [activeId, navigate, playUiSound])

  const minimizeApp = useCallback((id: AppId) => {
    setWindows(current => ({ ...current, [id]: current[id] ? { ...current[id]!, minimized: true } : current[id] }))
    if (activeId === id) {
      setActiveId(null)
      navigate('/')
    }
    playUiSound('close')
  }, [activeId, navigate, playUiSound])

  const toggleMaximize = useCallback((id: AppId) => {
    setWindows(current => ({ ...current, [id]: current[id] ? { ...current[id]!, maximized: !current[id]!.maximized, minimized: false } : current[id] }))
    focusApp(id)
    playUiSound('toggle')
  }, [focusApp, playUiSound])

  const moveWindow = useCallback((id: AppId, x: number, y: number) => {
    setWindows(current => ({ ...current, [id]: current[id] ? { ...current[id]!, x, y } : current[id] }))
  }, [])

  const resizeWindow = useCallback((id: AppId, width: number, height: number) => {
    setWindows(current => ({ ...current, [id]: current[id] ? { ...current[id]!, width, height } : current[id] }))
  }, [])

  const showDesktop = useCallback(() => {
    setWindows(current => Object.fromEntries(Object.entries(current).map(([key, value]) => [key, value ? { ...value, minimized: true } : value])))
    setActiveId(null)
    navigate('/')
    playUiSound('toggle')
  }, [navigate, playUiSound])

  const lock = useCallback(() => {
    setLocked(true)
    setActiveId(null)
    navigate('/')
    playUiSound('close')
  }, [navigate, playUiSound])

  useEffect(() => {
    const routedApp = APP_BY_PATH[location.pathname]
    if (routedApp && !locked) {
      if (!windows[routedApp.id]?.open || activeId !== routedApp.id) openApp(routedApp.id)
    } else if (location.pathname !== '/') {
      navigate('/')
    }
  }, [location.pathname, locked]) // Deep links open their app; internal actions update state directly.

  const value = useMemo<OSContextValue>(() => ({
    preferences, updatePreferences, resetPreferences, windows, activeId,
    openApp, closeApp, minimizeApp, toggleMaximize, focusApp, moveWindow, resizeWindow,
    showDesktop, lock, unlock: () => setLocked(false), locked,
    username: config.username || 'Guest', toast, notify, playUiSound,
  }), [preferences, updatePreferences, resetPreferences, windows, activeId, openApp, closeApp, minimizeApp, toggleMaximize, focusApp, moveWindow, resizeWindow, showDesktop, lock, locked, config.username, toast, notify, playUiSound])

  return <OSContext.Provider value={value}>{children}</OSContext.Provider>
}

export function useOS() {
  const context = useContext(OSContext)
  if (!context) throw new Error('useOS must be used inside OSProvider')
  return context
}
