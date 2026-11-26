@echo off
title COCA-COLA SHAKE - AUTO START ON BOOT SETUP
color 0B
cd /d "%~dp0"

echo =========================================================
echo   AUTO-START KIOSK ON WINDOWS BOOT
echo =========================================================
echo.
echo Script ini akan membuat shortcut di folder Startup Windows:
echo "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup"
echo.
echo Pilihan:
echo  [1] Aktifkan Auto-Start saat PC menyala (Kiosk langsung jalan)
echo  [2] Nonaktifkan / Hapus Auto-Start
echo  [3] Keluar
echo.

set /p choice="Pilih opsi (1/2/3): "

if "%choice%"=="1" (
    powershell -Command "$WshShell = New-Object -comObject WScript.Shell; $Shortcut = $WshShell.CreateShortcut(\"$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup\CocaColaShakeKiosk.lnk\"); $Shortcut.TargetPath = \"%~dp0..\START_KIOSK.bat\"; $Shortcut.WorkingDirectory = \"%~dp0..\"; $Shortcut.IconLocation = \"shell32.dll,220\"; $Shortcut.Save()"
    echo.
    echo [SUKSES] Auto-start berhasil diaktifkan!
    echo Sekarang saat PC / Mini PC dinyalakan, game Kiosk akan otomatis berjalan.
) else if "%choice%"=="2" (
    if exist "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\CocaColaShakeKiosk.lnk" (
        del /f /q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\CocaColaShakeKiosk.lnk"
        echo.
        echo [SUKSES] Shortcut Auto-start telah dihapus.
    ) else (
        echo.
        echo [INFO] Shortcut Auto-start tidak ditemukan.
    )
) else (
    echo Dibatalkan.
)

echo.
pause
