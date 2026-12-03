@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === Register Daily Windows Task Scheduler (Livedoor / 08:00 JST) ===
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\register-windows-task.ps1"
echo.
pause
