@echo off
title COCA-COLA SHAKE - LAUNCHER
color 0C
cd /d "%~dp0"

:: Cek apakah build produksi sudah lengkap (ada BUILD_ID)
if not exist ".next\BUILD_ID" (
    echo =========================================================
    echo [INFO] Build produksi belum ditemukan atau belum lengkap.
    echo Membangun aplikasi Next.js (next build)... Mohon tunggu...
    echo =========================================================
    where pnpm >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        call pnpm build
    ) else (
        call npm run build
    )
)

:: Jalankan script utama start_kiosk.bat
call scripts\start_kiosk.bat

echo.
pause
