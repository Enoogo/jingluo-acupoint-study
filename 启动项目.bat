@echo off
setlocal EnableExtensions
chcp 65001 >nul

rem Always run from the folder that contains this file.
set "ROOT=%~dp0"
set "HOST=127.0.0.1"
set "PORT=8000"
set "URL=http://%HOST%:%PORT%/"

rem Find PHP from PATH first, then use the PHP installation found on this computer.
set "PHP_EXE="
for /f "delims=" %%P in ('where php 2^>nul') do if not defined PHP_EXE set "PHP_EXE=%%P"
if not defined PHP_EXE if exist "D:\PortableSoftware\php-8.5.11-nts-Win32-vs17-x64\php.exe" set "PHP_EXE=D:\PortableSoftware\php-8.5.11-nts-Win32-vs17-x64\php.exe"

if not defined PHP_EXE (
    echo [ERROR] PHP was not found.
    echo Install PHP or add php.exe to PATH, then double-click this file again.
    pause
    exit /b 1
)

rem Reuse an already running local server when this launcher is opened again.
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction Stop ^| Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
    echo Starting local server with:
    echo   "%PHP_EXE%" -S %HOST%:%PORT% -t "%ROOT%"
    start "Jingluo local server" /D "%ROOT%" "%PHP_EXE%" -S %HOST%:%PORT% -t "%ROOT%"
    timeout /t 2 /nobreak >nul
)

start "" "%URL%"
exit /b 0
