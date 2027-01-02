
@echo off
setlocal

set "INSTALL=%LOCALAPPDATA%\Programs\AIShortcutUploads"

echo Removing AI Shortcut Uploads startup entry...

reg delete "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" ^
 /v "AI Shortcut Uploads" /f

taskkill /IM ai-shortcut-uploads.exe /F >nul 2>&1

echo Removing installed application...

if exist "%INSTALL%" rmdir /s /q "%INSTALL%"

echo.
echo AI Shortcut Uploads uninstalled.
pause
