@echo off
title Dai Kinh Bac - Che do Offline
cd /d "%~dp0"

echo ========================================
echo   DAI KINH BAC - KHOI DONG OFFLINE
echo ========================================
echo.
echo Dang khoi dong may chu tai http://127.0.0.1:4173
echo Trinh duyet se tu mo sau vai giay.
echo.
echo DUNG dong cua so nay trong luc dang su dung web.
echo Nhan Ctrl+C hoac dong cua so de tat may chu.
echo.

start "" cmd /c "timeout /t 3 >nul && start http://127.0.0.1:4173/"

call npm.cmd run dev

echo.
echo May chu da dung. Nhan phim bat ky de dong cua so nay.
pause >nul
