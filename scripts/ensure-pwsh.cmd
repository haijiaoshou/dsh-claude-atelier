@echo off
rem Resolve PowerShell 7 for the sibling installer/upgrade scripts.
rem This file is called, not run directly: it exports PWSH to the caller.
set "PWSH=pwsh"
where pwsh >nul 2>nul
if not errorlevel 1 exit /b 0
if exist "%ProgramFiles%\PowerShell\7\pwsh.exe" (
  set "PWSH=%ProgramFiles%\PowerShell\7\pwsh.exe"
  exit /b 0
)
where winget >nul 2>nul
if errorlevel 1 exit /b 1
echo PowerShell 7 was not found. Installing it for the current user with winget...
echo This needs an internet connection and may take a minute.
winget install --id Microsoft.PowerShell --exact --source winget --scope user --accept-source-agreements --accept-package-agreements --disable-interactivity
if errorlevel 1 exit /b 1
where pwsh >nul 2>nul
if not errorlevel 1 exit /b 0
if exist "%LOCALAPPDATA%\Microsoft\WindowsApps\pwsh.exe" (
  set "PWSH=%LOCALAPPDATA%\Microsoft\WindowsApps\pwsh.exe"
  exit /b 0
)
exit /b 1
