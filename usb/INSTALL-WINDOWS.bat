@echo off
title Install R0GU3 OS to USB
powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0Install-R0GU3-USB.ps1"
if errorlevel 1 echo.
echo Press any key to close this window.
pause >nul
