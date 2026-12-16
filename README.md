# R0GU3 OS 5.0

A colorful, local-first personal web desktop built with React 19, TypeScript, Vite, Tailwind CSS, and a custom WebGL2 renderer. It runs as a hosted app, an installable PWA, or a self-contained offline desktop from a USB drive.

## Desktop

- Ten existing productivity apps in persistent, focusable windows
- Drag, resize, minimize, maximize, close, and show-desktop controls
- Searchable application launcher (`Ctrl/Cmd + K`)
- Live GPU wallpaper with damped pointer response and a CSS fallback
- Three wallpaper styles, six accents, adjustable glow, speed, glass depth, and render quality
- Desktop agenda and system widgets
- Responsive full-screen app layout on small screens
- Reduced-motion support and optional synthesized interface sounds

## Applications

| App | Purpose |
| --- | --- |
| Web Browser | Tabs, bookmarks, history, sandboxed embeds, and external-tab launch |
| Notes | Searchable, pinnable local notes |
| Code Editor | Virtual files, file creation/search, syntax colors, and local save |
| Music Player | Playlists, playback controls, and visualizer |
| Calendar | Events and month/week/day views |
| Todo | Tasks, categories, priorities, and completion tracking |
| PassVault | User-created master password, PBKDF2-SHA-256, AES-GCM, and secure generation |
| JSON Formatter | Formatting, validation, and tree inspection |
| Color Picker | Color conversion and palette tools |
| Hash Generator | Local hash generation and comparison |

## Settings

The original application showcase is in **Settings → About**. Working panels also cover appearance, sound, account lock, storage export/import, network status, and system reset.

## Run locally

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

The production output is in `dist/`. Vite uses relative asset paths and the app uses `HashRouter` for static hosting.

To rebuild the complete portable installer archive:

```bash
python3 scripts/build-usb.py
```

This writes `release/R0GU3-OS-v5-USB-Installer.zip` using the templates in `usb/`.

## USB edition

Use the separate **R0GU3 OS 5.0 USB Installer** archive:

- **Windows:** extract everything and run `INSTALL-WINDOWS.bat`. Windows PowerShell is sufficient; Python is not required.
- **macOS / Linux:** run `INSTALL-MAC-LINUX.command`, or `python3 Install-R0GU3-USB.py`.
- Choose a USB destination, username, and password.
- Open `OPEN-R0GU3-OS.html` on the finished USB.

The USB payload embeds its JavaScript and CSS in `index.html`. This is intentional: Chromium commonly blocks external ES modules under `file://`. The USB copy does not need a server, Service Worker, Python, or PowerShell after installation.

### USB security and autorun boundaries

- Modern Windows, macOS, and Linux commonly block USB autorun. The reliable method is the included one-click launcher; automatic execution is not promised.
- USB credentials are stored as a random salt and PBKDF2-SHA-256 hash with 310,000 iterations, never as plaintext.
- This login gates the browser interface. It is **not full-disk encryption** and does not prevent inspection of static USB files.
- The browser is the isolation boundary. The app does not silently access host files, execute native shell commands, or write back to the USB.
- Browser-local data is tied to the browser, device, and origin. Use **Settings → Storage & data** to export/import a profile when moving computers.
- PassVault uses authenticated AES-GCM encryption with a key derived from its own master password. There is no recovery service.
- External websites still need internet and may refuse embedded display. Web Browser includes an external-tab action.

## PWA and offline updates

`public/manifest.webmanifest` and local icons support installation. The Service Worker is registered only over HTTP(S), uses network-first HTML, and cleans old R0GU3 caches. USB `file://` launches are independent of Service Worker support.

## Source layout

```text
src/
  apps/                 Ten application modules
  components/
    Layout.tsx          Status bar, dock, quick settings, and session menu
    LiveWallpaper.tsx   WebGL2 shader and fallback
  core/filesystem.ts    Code Editor virtual file system
  data/apps.tsx         Shared application registry
  os/
    OSContext.tsx       Window, preference, sound, and session state
    Desktop.tsx         Icons, greeting, and widgets
    WindowManager.tsx   Persistent application windows
    Launcher.tsx        Searchable command center
    AccessScreen.tsx    Boot, USB login, and lock screen
  pages/Settings.tsx    Showcase and working settings panels
public/
  icons/                Local PWA icons
  manifest.webmanifest
  r0gu3-config.js       Open preview default; replaced by USB installer
  sw.js
```

## Repository

https://github.com/r3dtr0/r0gu3-os

## License

MIT
