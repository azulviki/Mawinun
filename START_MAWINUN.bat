@echo off
setlocal
chcp 65001 >nul
title Mawinun - arrancar todo
set "SYS=%SystemRoot%\System32"

echo.
echo   Mawinun - Apache + MySQL + juego
echo   ================================
echo.

REM ---------- Apache ----------
"%SYS%\tasklist.exe" /FI "IMAGENAME eq httpd.exe" 2>nul | "%SYS%\find.exe" /i "httpd.exe" >nul
if errorlevel 1 (
  echo   Iniciando Apache...
  start "Apache" /min "C:\xampp\apache\bin\httpd.exe"
) else (
  echo   Apache ya estaba encendido.
)

REM ---------- MySQL ----------
"%SYS%\tasklist.exe" /FI "IMAGENAME eq mysqld.exe" 2>nul | "%SYS%\find.exe" /i "mysqld.exe" >nul
if errorlevel 1 (
  echo   Iniciando MySQL...
  start "MySQL" /min "C:\xampp\mysql\bin\mysqld.exe" --defaults-file=C:/xampp/mysql/bin/my.ini --standalone --console
) else (
  echo   MySQL ya estaba encendido.
)

echo.
echo   Esperando a que levanten los servicios...
"%SYS%\ping.exe" -n 7 127.0.0.1 >nul

echo   Abriendo el juego en el navegador...
start "" "http://localhost/Mawinun/"

echo.
echo   Listo! Todo corriendo en segundo plano:
echo     Juego        http://localhost/Mawinun/
echo     Formulario   http://localhost/Mawinun/?formulario=1
echo     Panel ABM    http://localhost/abm_mawinun/
echo     Base datos   http://localhost/phpmyadmin/
echo.
echo   Para apagar todo: STOP_MAWINUN.bat
echo.
"%SYS%\ping.exe" -n 8 127.0.0.1 >nul
endlocal
