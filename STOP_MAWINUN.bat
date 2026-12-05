@echo off
setlocal
chcp 65001 >nul
title Mawinun - apagar todo
set "SYS=%SystemRoot%\System32"

echo.
echo   Apagando MySQL (cierre ordenado) y Apache...
echo.

REM MySQL: cierre ordenado, asi no se corrompe la base
"C:\xampp\mysql\bin\mysqladmin.exe" -u root shutdown >nul 2>&1
if errorlevel 1 (
  "%SYS%\taskkill.exe" /F /IM mysqld.exe >nul 2>&1
)

REM Apache
"%SYS%\taskkill.exe" /F /IM httpd.exe >nul 2>&1

echo   Listo. Servicios apagados.
echo.
"%SYS%\ping.exe" -n 4 127.0.0.1 >nul
endlocal
