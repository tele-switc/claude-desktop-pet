@echo off
chcp 65001 >nul
title Install Claude Pet Watchdog (pet follows Claude Desktop)

set "APPDIR=%~dp0"
if "%APPDIR:~-1%"=="\" set "APPDIR=%APPDIR:~0,-1%"
set "VBS=%APPDIR%\pet-watchdog.vbs"
set "STARTUP=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
set "LINK=%STARTUP%\ClaudePetWatchdog.vbs"

if not exist "%VBS%" (
  echo Watchdog script not found: %VBS%
  pause
  exit /b 1
)

rem Generate startup launcher via PowerShell (passes project dir as argument; works from any clone path)
powershell.exe -NoProfile -WindowStyle Hidden -Command ^
  "$c=@('Set sh = CreateObject(\"WScript.Shell\")','sh.Run \"wscript.exe //b //nologo \"\"%VBS%\"\" \"\"%APPDIR%\"\"\", 0, False'); [System.IO.File]::WriteAllLines('%LINK%',$c,[System.Text.Encoding]::ASCII)"

echo Installed: %LINK%
echo Behavior: when Claude Desktop runs, the pet auto-starts (checked every 3s, hidden).

rem Start watchdog now
start "" wscript.exe //b //nologo "%VBS%" "%APPDIR%"
echo Watchdog started.

echo.
echo To disable: delete Startup\ClaudePetWatchdog.vbs, or set "petFollowDesktop": false
echo   in %%APPDATA%%\claude-desktop-pet\settings.json
timeout /t 3 >nul
exit /b 0
