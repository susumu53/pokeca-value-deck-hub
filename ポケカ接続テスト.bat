@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === Seesaa XML-RPC Connection Test ===
call npm.cmd run seesaa:check
echo.
pause
