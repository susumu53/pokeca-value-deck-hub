@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === Livedoor AtomPub Connection Test ===
call npm.cmd run livedoor:check
echo.
pause
