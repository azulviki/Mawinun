@echo off
setlocal
chcp 65001 >nul
title Mawinun - sincronizar ABM
set "SYS=%SystemRoot%\System32"
set "ORIGEN=C:\xampp\htdocs\abm_mawinun"

echo.
echo   Copia el ABM de C:\xampp\htdocs\abm_mawinun  hacia las otras dos copias
echo   (la del paquete MAWINUN_ENTREGA y la de TP 3\htdocs).
echo.

if not exist "%ORIGEN%\index.php" (
  echo   ERROR: no encuentro %ORIGEN%
  pause
  exit /b 1
)

"%SYS%\robocopy.exe" "C:\xampp\htdocs\abm_mawinun" "C:\Users\vikit\vikitik\UNA\INFORMÁTICA APLICADA I\TP 3\htdocs\abm_mawinun" /E /NFL /NDL /NJH /NJS /NP >nul
"%SYS%\robocopy.exe" "C:\xampp\htdocs\abm_mawinun" "C:\Users\vikit\vikitik\UNA\INFORMÁTICA APLICADA I\TP 3\MAWINUN_ENTREGA\xampp\htdocs\abm_mawinun" /E /NFL /NDL /NJH /NJS /NP >nul

echo   Listo. Recarga el panel con Ctrl+Shift+R
echo.
"%SYS%\ping.exe" -n 4 127.0.0.1 >nul
