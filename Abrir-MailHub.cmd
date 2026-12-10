@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1

set "MAILHUB_DEV="
set "ELECTRON_RUN_AS_NODE="
set "ELECTRON_EXE=%CD%\node_modules\electron\dist\electron.exe"
set "DESKTOP_APP=%CD%\apps\desktop"

if not exist "%CD%\apps\web\dist\index.html" goto :prepare
if not exist "%ELECTRON_EXE%" goto :prepare
if not exist "%DESKTOP_APP%\main.js" goto :prepare
if /i "%~1"=="--check" goto :check

start "" /d "%DESKTOP_APP%" "%ELECTRON_EXE%" .
if errorlevel 1 goto :failed
popd
exit /b 0

:check
echo MailHub pronto para abrir.
popd
exit /b 0

:prepare
echo O MailHub ainda nao esta pronto nesta pasta.
echo Clique duas vezes em Preparar-MailHub.cmd e tente novamente.
if /i not "%~1"=="--check" pause
popd
exit /b 2

:failed
echo Nao foi possivel abrir o MailHub. Rode Preparar-MailHub.cmd e tente novamente.
pause
popd
exit /b 1
