@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === Pokeca Financial Blog AutoPost (Livedoor) ===
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\run-local-autopost.ps1" -NoPause
set EXIT_CODE=%ERRORLEVEL%
echo.
if %EXIT_CODE% EQU 0 (
  echo [OK] Completed successfully.
) else (
  echo [ERROR] Failed with exit code %EXIT_CODE%. Check logs\ folder.
)
pause
exit /b %EXIT_CODE%
