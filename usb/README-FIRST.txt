R0GU3 OS 5.0 — PRESENTATION / PORTABLE USB EDITION
===================================================

A vivid personal web desktop with ten useful applications, persistent windows,
a live procedural wallpaper, local preferences, an encrypted password vault,
and profile export/import. No account server or internet connection is required
for the local tools.

QUICK INSTALL — WINDOWS
-----------------------
1. Extract this entire ZIP to a normal folder on your computer.
2. Double-click INSTALL-WINDOWS.bat.
3. Choose your USB drive, display username, and a password of 8+ characters.
   Password entry is hidden. The installer uses PBKDF2-SHA-256 with 310,000
   iterations and a random 128-bit salt. The plaintext password is not saved.
4. When installation finishes, open OPEN-R0GU3-OS.html on the USB drive.

Windows PowerShell is included with Windows; Python is not required for this path.
If your organization blocks scripts, run Install-R0GU3-USB.py with Python 3 instead.

QUICK INSTALL — macOS / LINUX
-----------------------------
1. Extract this entire ZIP.
2. Run INSTALL-MAC-LINUX.command with Python 3, or open a terminal here and run:
     python3 Install-R0GU3-USB.py
3. Choose the mounted USB drive, username, and password.
4. Open OPEN-R0GU3-OS.html on the USB drive.

On macOS, an unsigned .command file may require right-click > Open. The HTML
launcher has no such helper-script requirement. Linux users can also run:
     sh Open-R0GU3-OS-Linux.sh

AFTER INSTALLATION
------------------
The USB root contains:
  OPEN-R0GU3-OS.html             Recommended launcher for every platform
  Open-R0GU3-OS-Windows.bat     Optional Windows launcher
  Open-R0GU3-OS-macOS.command   Optional macOS launcher
  Open-R0GU3-OS-Linux.sh        Optional Linux launcher
  R0GU3-OS/                     Complete offline application
  READ-ME-R0GU3.txt             Short instructions for the USB itself

No Python, PowerShell, installation process, or administrator access is needed
when simply opening the finished USB on another computer. Use a current version
of Chrome, Edge, Firefox, or Safari for Web Crypto and the best visual support.

IMPORTANT — AUTORUN AND SECURITY
--------------------------------
* Modern Windows, macOS and Linux commonly block automatic execution from USB.
  R0GU3 OS therefore uses an obvious one-click launcher. Autorun is NOT promised.
* This is a browser-based desktop, not a bootable Linux kiosk or replacement OS.
  It does not boot through Ventoy and should not be treated as a boot ISO.
* The custom login gates the interface. It is NOT full-disk encryption and does
  not stop someone from inspecting static files on the drive.
* The actual isolation boundary is your browser sandbox. R0GU3 OS cannot silently
  read host files, run native shell commands, or write changes back to the USB.
* PassVault uses PBKDF2-SHA-256 and authenticated AES-GCM encryption. Its master
  password is separate from the USB login and cannot be recovered if forgotten.
* Browser-local data does not automatically roam between computers or origins.
  Use Settings > Storage & data > Export profile before moving, then Import profile.
* The live wallpaper needs WebGL2 for the full effect. A lightweight CSS fallback
  is included when WebGL is unavailable. Reduced-motion and battery-saver modes
  are available in Settings > Appearance.
* External websites in Web Browser still require internet and may block embedding.
  Use its "open in a regular browser tab" button when that happens.

MANUAL / DEMO INSTALLATION
--------------------------
For an open Guest desktop without a custom login, copy payload/R0GU3-OS and the
files in launchers to the USB root yourself. The included launchers expect the
app folder to be named R0GU3-OS. Custom credentials require an installer run.

SOURCE AND UPDATES
------------------
Project: https://github.com/r3dtr0/r0gu3-os
The separate source archive contains the React + TypeScript project.
