import type { ComponentType } from 'react'
import type { LucideIcon } from 'lucide-react'
import {
  Globe, FileText, Code2, Music, CalendarDays, CheckSquare,
  Shield, Braces, Palette, Hash, Settings,
} from 'lucide-react'
import WebBrowser from '../apps/webBrowser'
import Notes from '../apps/notes'
import CodeEditor from '../apps/codeEditor'
import MusicPlayer from '../apps/musicPlayer'
import Calendar from '../apps/calendar'
import Todo from '../apps/todo'
import PasswordManager from '../apps/passwordManager'
import JsonFormatter from '../apps/jsonFormatter'
import ColorPicker from '../apps/colorPicker'
import HashGenerator from '../apps/hashGenerator'
import SettingsPage from '../pages/Settings'

export type AppId = 'browser' | 'notes' | 'editor' | 'music' | 'calendar' | 'todo' | 'passwords' | 'json' | 'color' | 'hash' | 'settings'

export interface AppDefinition {
  id: AppId
  title: string
  shortTitle: string
  path: string
  description: string
  icon: LucideIcon
  color: string
  component: ComponentType
  width: number
  height: number
  category: 'Create' | 'Organize' | 'Utilities' | 'System'
}

export const APPS: AppDefinition[] = [
  { id: 'browser', title: 'Web Browser', shortTitle: 'Browser', path: '/browser', description: 'Tabs, bookmarks and history', icon: Globe, color: '#51d8ff', component: WebBrowser, width: 1040, height: 680, category: 'Utilities' },
  { id: 'notes', title: 'Notes', shortTitle: 'Notes', path: '/notes', description: 'Thoughts, saved as you type', icon: FileText, color: '#ffbd59', component: Notes, width: 940, height: 650, category: 'Create' },
  { id: 'editor', title: 'Code Editor', shortTitle: 'Editor', path: '/editor', description: 'A focused local coding space', icon: Code2, color: '#58ed9b', component: CodeEditor, width: 1080, height: 690, category: 'Create' },
  { id: 'music', title: 'Music Player', shortTitle: 'Music', path: '/music', description: 'Playlists and live visualizer', icon: Music, color: '#ff71ce', component: MusicPlayer, width: 900, height: 660, category: 'Create' },
  { id: 'calendar', title: 'Calendar', shortTitle: 'Calendar', path: '/calendar', description: 'Events, plans and reminders', icon: CalendarDays, color: '#a98bff', component: Calendar, width: 1040, height: 700, category: 'Organize' },
  { id: 'todo', title: 'Todo', shortTitle: 'Todo', path: '/todo', description: 'Tasks with useful priorities', icon: CheckSquare, color: '#4fe1c1', component: Todo, width: 960, height: 660, category: 'Organize' },
  { id: 'passwords', title: 'Password Manager', shortTitle: 'Vault', path: '/passwords', description: 'A local personal password space', icon: Shield, color: '#ff7185', component: PasswordManager, width: 1000, height: 670, category: 'Utilities' },
  { id: 'json', title: 'JSON Formatter', shortTitle: 'JSON', path: '/json', description: 'Format, inspect and validate', icon: Braces, color: '#78a9ff', component: JsonFormatter, width: 1000, height: 660, category: 'Create' },
  { id: 'color', title: 'Color Picker', shortTitle: 'Colors', path: '/color', description: 'Build and copy color palettes', icon: Palette, color: '#ff9866', component: ColorPicker, width: 900, height: 670, category: 'Create' },
  { id: 'hash', title: 'Hash Generator', shortTitle: 'Hash', path: '/hash', description: 'Generate and compare hashes', icon: Hash, color: '#d890ff', component: HashGenerator, width: 900, height: 630, category: 'Utilities' },
  { id: 'settings', title: 'Settings', shortTitle: 'Settings', path: '/settings', description: 'Make the desktop yours', icon: Settings, color: '#c8d1dc', component: SettingsPage, width: 980, height: 690, category: 'System' },
]

export const PRODUCTIVITY_APPS = APPS.filter(app => app.id !== 'settings')
export const APP_BY_PATH = Object.fromEntries(APPS.map(app => [app.path, app])) as Record<string, AppDefinition>
export const APP_BY_ID = Object.fromEntries(APPS.map(app => [app.id, app])) as Record<AppId, AppDefinition>
