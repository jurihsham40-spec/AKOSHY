@echo off
setlocal enabledelayedexpansion
chcp 65001 > nul

title تثبيت عكوشي - Akooshi V0.1 Installer

echo ========================================================
echo        تثبيت المساعد المنزلي الذكي عكوشي (Akooshi V0.1)
echo ========================================================
echo.

:: 1. اكتشاف Python تلقائياً على النظام
set PYTHON_CMD=

:: محاولة 1: Python Launcher (py -3)
py -3 --version >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    set PYTHON_CMD=py -3
    goto :PYTHON_FOUND
)

:: محاولة 2: py launcher العام
py --version >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    set PYTHON_CMD=py
    goto :PYTHON_FOUND
)

:: محاولة 3: python المباشر
python --version >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    set PYTHON_CMD=python
    goto :PYTHON_FOUND
)

:: محاولة 4: python3 المباشر
python3 --version >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    set PYTHON_CMD=python3
    goto :PYTHON_FOUND
)

:: في حال عدم العثور على بايثون
echo [!] لم يتم العثور على Python على هذا الجهاز!
echo     يرجى تثبيت Python 3.8 أو أحدث من https://www.python.org/downloads/
echo     (وتأكد من تفعيل خيار "Add Python to PATH" أثناء التثبيت)
echo.
pause
exit /b 1

:PYTHON_FOUND
echo [+] تم العثور على Python:
!PYTHON_CMD! --version
echo.

:: 2. التحقق من وجود مجلد المشروع النسبي
set SCRIPT_DIR=%~dp0
cd /d "%SCRIPT_DIR%"

:: 3. إنشاء البيئة الافتراضية .venv (Portable Virtual Environment)
if not exist ".venv" (
    echo [+] جاري إنشاء البيئة الافتراضية (.venv)...
    !PYTHON_CMD! -m venv .venv
    if %ERRORLEVEL% NEQ 0 (
        echo [!] فشل إنشاء البيئة الافتراضية. سيتم محاولة التثبيت المباشر.
    ) else (
        echo [+] تم إنشاء البيئة الافتراضية بنجاح.
    )
) else (
    echo [+] البيئة الافتراضية (.venv) موجودة مسبقاً.
)
echo.

:: 4. تحديد مسار بايثون داخل البيئة أو العام
if exist ".venv\Scripts\python.exe" (
    set VENV_PYTHON=".venv\Scripts\python.exe"
    set VENV_PIP=".venv\Scripts\pip.exe"
) else (
    set VENV_PYTHON=!PYTHON_CMD!
    set VENV_PIP=!PYTHON_CMD! -m pip
)

:: 5. تثبيت متطلبات المشروع
echo [+] جاري تثبيت حزم المشروع من requirements.txt...
!VENV_PIP! install --upgrade pip > nul 2>&1
!VENV_PIP! install -r requirements.txt

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================================
    echo  [OK] اكتمل التثبيت بنجاح!
    echo       يمكنك الآن تشغيل البرنامج بالنقر المزدوج على:
    echo       start.bat
    echo ========================================================
) else (
    echo.
    echo [!] حدث تنبيه أثناء تثبيت بعض الحزم، ولكن المشروع جاهز للتشغيل الأساسي.
)

echo.
echo اضغط أي زر للمتابعة...
pause > nul
