@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1

where node.exe >nul 2>&1 || goto :node_missing
where npm.cmd >nul 2>&1 || goto :node_missing
node -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit(major === 22 && minor >= 13 || major >= 24 ? 0 : 1)"
if errorlevel 1 goto :node_missing

echo Preparando os componentes do MailHub...
call npm.cmd ci --include=dev
if errorlevel 1 goto :failed
if exist "%CD%\node_modules\electron\dist\electron.exe" goto :build
if not exist "%CD%\node_modules\electron\install.js" goto :electron_missing
echo Instalando o Electron da versao fixa do projeto...
node "node_modules\electron\install.js"
if errorlevel 1 goto :electron_missing
if not exist "%CD%\node_modules\electron\dist\electron.exe" goto :electron_missing

:build

echo Preparando a interface...
call npm.cmd run build -w @mailhub/web
if errorlevel 1 goto :failed
call "%~dp0Abrir-MailHub.cmd" --check
if errorlevel 1 goto :failed
echo Concluido. Use Abrir-MailHub.cmd para entrar.
if /i not "%~1"=="--ci" pause
popd
exit /b 0

:node_missing
echo Instale o Node.js 22.13 ou superior na linha 22, ou Node.js 24 ou superior.
goto :failed

:electron_missing
echo O npm nao instalou o Electron. Confira as mensagens acima.

:failed
echo A preparacao nao terminou. Nenhuma conta Gmail foi removida.
if /i not "%~1"=="--ci" pause
popd
exit /b 1
