@echo off
call "%~dp0scripts\upgrade-match.cmd" %*
exit /b %ERRORLEVEL%
