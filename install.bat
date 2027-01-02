
@echo off
setlocal

set "PROJECT=%~dp0"
set "INSTALL=%LOCALAPPDATA%\Programs\AIShortcutUploads"

echo Publishing AI Shortcut Uploads...

dotnet publish "%PROJECT%ai-shortcut-uploads.csproj" -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -o "%INSTALL%"

if errorlevel 1 (
    echo.
    echo Publish failed.
    pause
    exit /b 1
)

echo.
echo Installing startup entry...

reg add "HKCU\Software\Microsoft\Windows\CurrentVersion\Run" ^
 /v "AI Shortcut Uploads" ^
 /t REG_SZ ^
 /d "\"%INSTALL%\ai-shortcut-uploads.exe\"" /f

if errorlevel 1 (
    echo Startup registration failed.
    pause
    exit /b 1
)

echo.
echo Installation complete.
echo Launching application...

start "" "%INSTALL%\ai-shortcut-uploads.exe"

echo.
pause
