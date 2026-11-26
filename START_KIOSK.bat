@echo off
title COCA-COLA SHAKE - LAUNCHER
color 0C
cd /d "%~dp0"

:: Cek apakah build produksi sudah ada, jika belum otomatis build dulu
if not exist ".next" (
    echo [INFO] Build produksi belum ditemukan. Membangun aplikasi terlebih dahulu...
    where pnpm >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        call pnpm build
    ) else (
        call npm run build
    )
)

:: Jalankan script utama start_kiosk.bat
call scripts\start_kiosk.bat
