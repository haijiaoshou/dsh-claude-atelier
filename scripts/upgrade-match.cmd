@echo off
setlocal
chcp 65001 >nul
call "%~dp0ensure-pwsh.cmd"
if errorlevel 1 (
  echo PowerShell 7 ^(pwsh^) is required. Install it from https://aka.ms/powershell and run this file again.
  if not "%DSH_SKIN_NO_PAUSE%"=="1" pause
  exit /b 1
)
"%PWSH%" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0upgrade-match.ps1" -Action upgrade %*
set "RC=%ERRORLEVEL%"
if not "%DSH_SKIN_NO_PAUSE%"=="1" pause
exit /b %RC%
