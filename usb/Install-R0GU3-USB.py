#!/usr/bin/env python3
"""R0GU3 OS 5.0 portable USB installer. Standard-library only."""
from __future__ import annotations
import argparse
import base64
import getpass
import hashlib
import json
import os
from pathlib import Path
import platform
import secrets
import shutil
import sys
from datetime import datetime, timezone

ITERATIONS = 310_000
APP_DIR = Path(__file__).resolve().parent / "payload" / "R0GU3-OS"
LAUNCHERS = Path(__file__).resolve().parent / "launchers"


def removable_drives() -> list[Path]:
    system = platform.system()
    found: list[Path] = []
    if system == "Windows":
        try:
            import ctypes
            bitmask = ctypes.windll.kernel32.GetLogicalDrives()
            for index in range(26):
                if bitmask & (1 << index):
                    root = f"{chr(65 + index)}:\\"
                    if ctypes.windll.kernel32.GetDriveTypeW(root) == 2:
                        found.append(Path(root))
        except Exception:
            pass
    elif system == "Darwin":
        found = [path for path in Path("/Volumes").iterdir() if path.is_dir() and path.name != "Macintosh HD"]
    else:
        user = os.environ.get("USER", "")
        for parent in (Path("/media") / user, Path("/run/media") / user, Path("/mnt")):
            if parent.is_dir():
                found.extend(path for path in parent.iterdir() if path.is_dir())
    return found


def choose_destination(value: str | None) -> Path:
    if value:
        return Path(value).expanduser().resolve()
    drives = removable_drives()
    print("\nR0GU3 OS 5.0 — USB INSTALLER")
    print("The app will be copied to a drive you choose. No system files are changed.\n")
    if drives:
        print("Detected removable or mounted drives:")
        for index, drive in enumerate(drives, 1):
            print(f"  {index}. {drive}")
        print("  0. Enter a different folder")
        choice = input("Select a drive [0]: ").strip() or "0"
        if choice.isdigit() and 1 <= int(choice) <= len(drives):
            return drives[int(choice) - 1].resolve()
    raw = input("USB drive or destination folder: ").strip().strip('"')
    if not raw:
        raise ValueError("A destination is required.")
    return Path(raw).expanduser().resolve()


def choose_username(value: str | None) -> str:
    while True:
        username = (value or input("Display username: ").strip()).strip()
        value = None
        if 1 <= len(username) <= 32 and all(ord(char) >= 32 for char in username):
            return username
        print("Use 1–32 printable characters.")


def choose_password(non_interactive: str | None) -> str:
    if non_interactive is not None:
        if len(non_interactive) < 8:
            raise ValueError("The password must contain at least 8 characters.")
        return non_interactive
    while True:
        password = getpass.getpass("USB password (hidden, minimum 8 characters): ")
        if len(password) < 8:
            print("Use at least 8 characters.")
            continue
        if len(password) > 256:
            print("Use no more than 256 characters.")
            continue
        confirmation = getpass.getpass("Confirm USB password (hidden): ")
        if password != confirmation:
            print("Passwords do not match. Try again.")
            continue
        return password


def safe_destination(path: Path) -> None:
    if path == Path(path.anchor):
        raise ValueError("Choose a folder on the USB drive, not the root of a system disk.")
    if APP_DIR in path.parents or path == APP_DIR:
        raise ValueError("The destination cannot be the installer’s own payload folder.")


def install(destination: Path, username: str, password: str, assume_yes: bool) -> None:
    if not APP_DIR.is_dir() or not (APP_DIR / "index.html").is_file():
        raise ValueError("The application payload is missing. Extract the complete installer ZIP and try again.")
    safe_destination(destination)
    destination.mkdir(parents=True, exist_ok=True)
    target = destination / "R0GU3-OS"
    if target.exists() and not assume_yes:
        answer = input(f"{target} already exists. Update it and replace its login profile? [y/N] ").strip().lower()
        if answer not in ("y", "yes"):
            print("Installation cancelled; no files were changed.")
            return
    required = sum(file.stat().st_size for file in APP_DIR.rglob("*") if file.is_file()) + 1_000_000
    disk = shutil.disk_usage(destination)
    if disk.total > 0 and disk.free < required:
        raise ValueError("There is not enough free space on the selected drive.")

    print("\nCopying the offline desktop…")
    target.mkdir(parents=True, exist_ok=True)
    shutil.copytree(APP_DIR, target, dirs_exist_ok=True)
    for launcher in LAUNCHERS.iterdir():
        if launcher.is_file():
            shutil.copy2(launcher, destination / launcher.name)

    print("Creating your salted PBKDF2-SHA-256 login profile…")
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, ITERATIONS)
    config = {
        "requireAuth": True,
        "username": username,
        "passwordHash": digest.hex(),
        "salt": base64.b64encode(salt).decode("ascii"),
        "iterations": ITERATIONS,
        "installedAt": datetime.now(timezone.utc).isoformat(),
    }
    (target / "r0gu3-config.js").write_text(
        "// Generated locally by the R0GU3 USB installer. No plaintext password is stored.\n"
        "window.R0GU3_CONFIG = " + json.dumps(config, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    readme = f"""R0GU3 OS 5.0 — {username}'s USB desktop

OPEN IT
  Windows: double-click Open-R0GU3-OS-Windows.bat or OPEN-R0GU3-OS.html
  macOS:   double-click OPEN-R0GU3-OS.html (or right-click the .command file and Open)
  Linux:   double-click OPEN-R0GU3-OS.html or run Open-R0GU3-OS-Linux.sh

Your username is: {username}
Your password was not written to this drive. Only its salted PBKDF2-SHA-256 hash is stored.

IMPORTANT
  Modern Windows, macOS and Linux normally block automatic USB execution.
  Opening the included launcher is the reliable, one-step method.
  The login gates this browser interface; it is not disk encryption.
  Browser data stays in the current browser/origin. Use Settings > Storage & data
  to export or import your profile when moving between computers.
  The desktop is offline. External websites still need an internet connection.
"""
    (destination / "READ-ME-R0GU3.txt").write_text(readme, encoding="utf-8")
    for name in ("Open-R0GU3-OS-macOS.command", "Open-R0GU3-OS-Linux.sh"):
        try:
            (destination / name).chmod(0o755)
        except OSError:
            pass
    print(f"\nInstalled successfully to {target}")
    print(f"Open {destination / 'OPEN-R0GU3-OS.html'} to start.")
    print("No administrator access was required. Automatic launch on insertion is not promised.")


def main() -> int:
    parser = argparse.ArgumentParser(description="Install R0GU3 OS to a personal USB drive.")
    parser.add_argument("--destination", help="USB drive or destination folder")
    parser.add_argument("--username", help="Display username")
    parser.add_argument("--password-env", help="Read the password from this environment variable (for automation)")
    parser.add_argument("--yes", action="store_true", help="Allow updating an existing installation")
    args = parser.parse_args()
    try:
        password = None
        if args.password_env:
            if args.password_env not in os.environ:
                raise ValueError(f"Environment variable {args.password_env} is not set.")
            password = os.environ[args.password_env]
        destination = choose_destination(args.destination)
        username = choose_username(args.username)
        password = choose_password(password)
        install(destination, username, password, args.yes)
        return 0
    except (ValueError, OSError) as error:
        print(f"\nInstallation failed: {error}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("\nInstallation cancelled.", file=sys.stderr)
        return 130


if __name__ == "__main__":
    raise SystemExit(main())
