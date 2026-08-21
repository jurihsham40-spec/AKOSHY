@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

title عكوشي - المساعد الصوتي المنزلي (Akooshi V0.1)

set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%"

:: 1. تشغيل عبر البيئة الافتراضية إذا كانت موجودة
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" -m app.main %*
    goto :END
)

:: 2. محاولة التشغيل عبر Python Launcher العام
py -3 --version >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    py -3 -m app.main %*
    goto :END
)

py --version >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    py -m app.main %*
    goto :END
)

python --version >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    python -m app.main %*
    goto :END
)

echo [!] لم يتم العثور على Python لتشغيل البرنامج.
echo     يرجى تشغيل install.bat أولاً.
echo.
pause
exit /b 1

:END
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [!] تم إيقاف البرنامج أو حدوث خطأ.
    pause
)
